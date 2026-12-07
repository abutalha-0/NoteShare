"""Event fanout and inbox access rules."""

import uuid

from django.utils import timezone

from accounts.models import AccountStatus
from notes.queries import visible_notes
from discussions.services import visible_topics

from .models import Notification, NotificationKind


class NotificationError(Exception):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.status = status


def eligible(user):
    return user.status == AccountStatus.ACTIVE and user.email_verified_at is not None


def emit(recipient, actor, kind, message, **target):
    if recipient.pk == actor.pk or not eligible(recipient):
        return None
    return Notification.objects.create(recipient=recipient, actor=actor, kind=kind, message=message[:240], **target)


def note_published(note):
    from profiles.models import Profile
    recipients = Profile.objects.select_related('user').filter(department_id=note.department_id, user__status=AccountStatus.ACTIVE, user__email_verified_at__isnull=False).exclude(user_id=note.publisher_id)
    for profile in recipients.iterator(chunk_size=500):
        emit(profile.user, note.publisher, NotificationKind.NEW_NOTE, f'New note in your department: {note.title}', note=note)


def note_liked(note, actor):
    emit(note.publisher, actor, NotificationKind.NOTE_LIKE, 'Someone liked your note.', note=note)


def note_commented(comment):
    recipients = {comment.note.publisher_id: comment.note.publisher}
    if comment.parent_comment_id:
        recipients[comment.parent_comment.author_id] = comment.parent_comment.author
    for recipient in recipients.values():
        emit(recipient, comment.author, NotificationKind.NOTE_COMMENT, 'Someone commented on your note discussion.', note_comment=comment)


def discussion_replied(reply):
    recipients = {reply.topic.author_id: reply.topic.author}
    if reply.parent_reply_id:
        recipients[reply.parent_reply.author_id] = reply.parent_reply.author
    for recipient in recipients.values():
        emit(recipient, reply.author, NotificationKind.DISCUSSION_REPLY, 'Someone replied to your discussion.', discussion_reply=reply)


def moderation_updated(case, actor, owner):
    recipients = {report.reporter_id: report.reporter for report in case.reports.select_related('reporter')}
    recipients[owner.pk] = owner
    for recipient in recipients.values():
        emit(recipient, actor, NotificationKind.MODERATION_UPDATE, 'A moderation case was updated.', moderation_case=case)


def destination(item, user):
    if item.kind in {NotificationKind.NEW_NOTE, NotificationKind.NOTE_LIKE}:
        return f'/notes/{item.note_id}' if visible_notes().filter(pk=item.note_id).exists() else None
    if item.kind == NotificationKind.NOTE_COMMENT:
        comment = item.note_comment
        if comment.deleted_at or comment.moderation_hidden_at:
            return None
        return f'/notes/{comment.note_id}' if visible_notes().filter(pk=comment.note_id).exists() else None
    if item.kind == NotificationKind.DISCUSSION_REPLY:
        reply = item.discussion_reply
        if reply.deleted_at or reply.moderation_hidden_at:
            return None
        return f'/discussions/{reply.topic_id}' if visible_topics().filter(pk=reply.topic_id).exists() else None
    if item.kind == NotificationKind.MODERATION_UPDATE:
        from moderation.services import is_moderator
        case = item.moderation_case
        if is_moderator(user):
            return f'/moderation/cases/{case.pk}'
    return None


def serialize(item, user):
    target = next(({'type': name, 'id': str(getattr(item, f'{name}_id'))} for name in ('note', 'note_comment', 'discussion_topic', 'discussion_reply', 'moderation_case') if getattr(item, f'{name}_id')), None)
    return {'id': str(item.id), 'kind': item.kind, 'actor_id': str(item.actor_id) if item.actor_id else None, 'target': target, 'message': item.message, 'created_at': item.created_at.isoformat(), 'read_at': item.read_at.isoformat() if item.read_at else None, 'destination': destination(item, user)}


def mark_read(user, item_id):
    try:
        item_id = uuid.UUID(str(item_id))
    except (TypeError, ValueError, AttributeError) as exc:
        raise NotificationError('Invalid notification ID.') from exc
    item = Notification.objects.filter(pk=item_id, recipient=user).first()
    if item is None:
        raise NotificationError('Notification not found.', 404)
    if item.read_at is None:
        item.read_at = timezone.now()
        item.save(update_fields=['read_at'])
    return serialize(item, user)
