"""Independent discussion topics and threaded replies."""

import uuid

from django.conf import settings
from django.db import models
from django.utils import timezone


class DiscussionStatus(models.TextChoices):
    OPEN = 'open', 'Open'
    CLOSED = 'closed', 'Closed'


class DiscussionTopic(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name='discussion_topics', db_column='author_id')
    title = models.CharField(max_length=140)
    description = models.TextField(null=True, blank=True)
    status = models.CharField(max_length=6, choices=DiscussionStatus.choices, default=DiscussionStatus.OPEN)
    created_at = models.DateTimeField(default=timezone.now, editable=False)
    updated_at = models.DateTimeField(auto_now=True)
    closed_at = models.DateTimeField(null=True, blank=True)
    deleted_at = models.DateTimeField(null=True, blank=True)
    moderation_hidden_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'discussion_topics'
        indexes = [
            models.Index(fields=['status', 'created_at'], name='disc_topics_status_date_idx'),
            models.Index(fields=['author', 'created_at'], name='disc_topics_author_date_idx'),
        ]
        constraints = [
            models.CheckConstraint(condition=models.Q(status__in=DiscussionStatus.values), name='disc_topics_status_valid'),
            models.CheckConstraint(
                condition=(models.Q(status=DiscussionStatus.OPEN, closed_at__isnull=True) | models.Q(status=DiscussionStatus.CLOSED, closed_at__isnull=False)),
                name='disc_topics_closed_date_valid',
            ),
        ]


class DiscussionReply(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    topic = models.ForeignKey(DiscussionTopic, on_delete=models.PROTECT, related_name='replies', db_column='topic_id')
    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name='discussion_replies', db_column='author_id')
    parent_reply = models.ForeignKey('self', on_delete=models.PROTECT, null=True, blank=True, related_name='replies', db_column='parent_reply_id')
    body = models.TextField()
    created_at = models.DateTimeField(default=timezone.now, editable=False)
    updated_at = models.DateTimeField(auto_now=True)
    deleted_at = models.DateTimeField(null=True, blank=True)
    moderation_hidden_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'discussion_replies'
        indexes = [
            models.Index(fields=['topic', 'created_at'], name='disc_replies_topic_date_idx'),
            models.Index(fields=['author', 'created_at'], name='disc_replies_author_date_idx'),
        ]
