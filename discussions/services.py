"""Discussion validation, ownership, and state transitions."""

import uuid

from django.db import transaction
from django.utils import timezone

from .models import DiscussionReply, DiscussionStatus, DiscussionTopic


class DiscussionError(Exception):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.status = status


def parse_uuid(value, field='id'):
    try:
        return uuid.UUID(str(value))
    except (TypeError, ValueError, AttributeError) as exc:
        raise DiscussionError(f'{field} must be a valid UUID.') from exc


def clean_text(value, field, limit, required=True):
    if value is None and not required:
        return None
    if not isinstance(value, str):
        raise DiscussionError(f'{field} must be text.')
    value = value.strip()
    if len(value) > limit or (required and not value) or any(ord(char) < 32 and char not in '\n\t' for char in value):
        raise DiscussionError(f'{field} must contain at most {limit} valid characters' + (' and cannot be empty.' if required else '.'))
    return value or None


def topic_fields(data, creating=False):
    if not isinstance(data, dict):
        raise DiscussionError('A JSON object is required.')
    if set(data) - {'title', 'description'}:
        raise DiscussionError('Only title and description may be changed.')
    if (creating and 'title' not in data) or not data:
        raise DiscussionError('A title is required.' if creating else 'At least one field is required.')
    fields = {}
    if 'title' in data:
        fields['title'] = clean_text(data['title'], 'title', 140)
    if 'description' in data:
        fields['description'] = clean_text(data['description'], 'description', 5000, required=False)
    return fields


def visible_topics():
    return DiscussionTopic.objects.filter(
        deleted_at__isnull=True, moderation_hidden_at__isnull=True,
        author__status='active', author__email_verified_at__isnull=False,
    )


def public_topic(topic_id):
    topic = visible_topics().select_related('author', 'author__profile').filter(pk=parse_uuid(topic_id)).first()
    if topic is None:
        raise DiscussionError('Discussion not found.', 404)
    return topic


def own_topic(user, topic_id, lock=False):
    query = DiscussionTopic.objects.select_for_update() if lock else DiscussionTopic.objects
    topic = query.filter(pk=parse_uuid(topic_id), author=user, deleted_at__isnull=True).first()
    if topic is None:
        raise DiscussionError('Discussion not found.', 404)
    return topic


def create_topic(user, data):
    return DiscussionTopic.objects.create(author=user, **topic_fields(data, creating=True))


def update_topic(user, topic_id, data):
    fields = topic_fields(data)
    with transaction.atomic():
        topic = own_topic(user, topic_id, lock=True)
        if topic.status != DiscussionStatus.OPEN or topic.moderation_hidden_at:
            raise DiscussionError('This discussion cannot be edited in its current state.', 409)
        for key, value in fields.items():
            setattr(topic, key, value)
        topic.save(update_fields=[*fields, 'updated_at'])
    return topic


def close_topic(user, topic_id):
    with transaction.atomic():
        topic = own_topic(user, topic_id, lock=True)
        if topic.moderation_hidden_at:
            raise DiscussionError('This discussion cannot be closed in its current state.', 409)
        if topic.status == DiscussionStatus.OPEN:
            topic.status = DiscussionStatus.CLOSED
            topic.closed_at = timezone.now()
            topic.save(update_fields=['status', 'closed_at', 'updated_at'])
    return topic


def delete_topic(user, topic_id):
    with transaction.atomic():
        topic = own_topic(user, topic_id, lock=True)
        topic.deleted_at = timezone.now()
        topic.save(update_fields=['deleted_at', 'updated_at'])
    return {'deleted': True}


def visible_replies(topic):
    return DiscussionReply.objects.filter(topic=topic).select_related('author', 'author__profile').order_by('created_at', 'id')


def reply_fields(data, creating=False):
    if not isinstance(data, dict) or set(data) - ({'body', 'parent_reply_id'} if creating else {'body'}):
        raise DiscussionError('Invalid reply fields.')
    if 'body' not in data or (not creating and set(data) != {'body'}):
        raise DiscussionError('A reply body is required.')
    fields = {'body': clean_text(data['body'], 'body', 5000)}
    if creating:
        fields['parent_reply_id'] = parse_uuid(data['parent_reply_id'], 'parent_reply_id') if data.get('parent_reply_id') is not None else None
    return fields


def create_reply(user, topic_id, data):
    fields = reply_fields(data, creating=True)
    with transaction.atomic():
        topic = DiscussionTopic.objects.select_for_update().filter(pk=parse_uuid(topic_id)).first()
        if topic is None or not visible_topics().filter(pk=topic.pk).exists():
            raise DiscussionError('Discussion not found.', 404)
        if topic.status != DiscussionStatus.OPEN:
            raise DiscussionError('This discussion is closed.', 409)
        parent_id = fields.pop('parent_reply_id')
        parent = None
        if parent_id:
            parent = DiscussionReply.objects.filter(pk=parent_id, topic=topic, deleted_at__isnull=True, moderation_hidden_at__isnull=True).first()
            if parent is None:
                raise DiscussionError('Parent reply must belong to this discussion and be available.')
        reply = DiscussionReply.objects.create(topic=topic, author=user, parent_reply=parent, **fields)
        from notifications.services import discussion_replied
        discussion_replied(reply)
    return DiscussionReply.objects.select_related('author', 'author__profile').get(pk=reply.pk)


def own_reply(user, topic_id, reply_id, lock=False):
    topic = public_topic(topic_id)
    query = DiscussionReply.objects.select_for_update() if lock else DiscussionReply.objects
    reply = query.filter(pk=parse_uuid(reply_id, 'reply_id'), topic=topic, author=user).first()
    if reply is None:
        raise DiscussionError('Reply not found.', 404)
    return reply


def update_reply(user, topic_id, reply_id, data):
    fields = reply_fields(data)
    with transaction.atomic():
        reply = own_reply(user, topic_id, reply_id, lock=True)
        if reply.topic.status != DiscussionStatus.OPEN or reply.deleted_at or reply.moderation_hidden_at:
            raise DiscussionError('This reply cannot be edited in its current state.', 409)
        reply.body = fields['body']
        reply.save(update_fields=['body', 'updated_at'])
    return DiscussionReply.objects.select_related('author', 'author__profile').get(pk=reply.pk)


def delete_reply(user, topic_id, reply_id):
    with transaction.atomic():
        reply = own_reply(user, topic_id, reply_id, lock=True)
        if not reply.deleted_at:
            reply.deleted_at = timezone.now()
            reply.save(update_fields=['deleted_at', 'updated_at'])
    return reply
