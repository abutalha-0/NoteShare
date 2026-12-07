"""Recipient-owned notification events with one content destination."""

import uuid

from django.conf import settings
from django.db import models
from django.utils import timezone


class NotificationKind(models.TextChoices):
    DISCUSSION_REPLY = 'discussion_reply', 'Discussion reply'
    NOTE_COMMENT = 'note_comment', 'Note comment'
    NOTE_LIKE = 'note_like', 'Note like'
    NEW_NOTE = 'new_note', 'New note'
    MODERATION_UPDATE = 'moderation_update', 'Moderation update'


class Notification(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    recipient = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name='notifications', db_column='recipient_id')
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, null=True, blank=True, related_name='notifications_sent', db_column='actor_id')
    kind = models.CharField(max_length=17, choices=NotificationKind.choices)
    note = models.ForeignKey('notes.Note', on_delete=models.PROTECT, null=True, blank=True, db_column='note_id')
    note_comment = models.ForeignKey('notes.NoteComment', on_delete=models.PROTECT, null=True, blank=True, db_column='note_comment_id')
    discussion_topic = models.ForeignKey('discussions.DiscussionTopic', on_delete=models.PROTECT, null=True, blank=True, db_column='discussion_topic_id')
    discussion_reply = models.ForeignKey('discussions.DiscussionReply', on_delete=models.PROTECT, null=True, blank=True, db_column='discussion_reply_id')
    moderation_case = models.ForeignKey('moderation.ModerationCase', on_delete=models.PROTECT, null=True, blank=True, db_column='moderation_case_id')
    message = models.CharField(max_length=240)
    created_at = models.DateTimeField(default=timezone.now, editable=False)
    read_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'notifications'
        indexes = [models.Index(fields=['recipient', 'read_at', 'created_at'], name='notif_rec_read_date_idx'), models.Index(fields=['recipient', 'created_at'], name='notif_rec_date_idx')]
        constraints = [
            models.CheckConstraint(condition=models.Q(kind__in=NotificationKind.values), name='notification_kind_valid'),
            models.CheckConstraint(condition=(
                models.Q(note__isnull=False, note_comment__isnull=True, discussion_topic__isnull=True, discussion_reply__isnull=True, moderation_case__isnull=True)
                | models.Q(note__isnull=True, note_comment__isnull=False, discussion_topic__isnull=True, discussion_reply__isnull=True, moderation_case__isnull=True)
                | models.Q(note__isnull=True, note_comment__isnull=True, discussion_topic__isnull=False, discussion_reply__isnull=True, moderation_case__isnull=True)
                | models.Q(note__isnull=True, note_comment__isnull=True, discussion_topic__isnull=True, discussion_reply__isnull=False, moderation_case__isnull=True)
                | models.Q(note__isnull=True, note_comment__isnull=True, discussion_topic__isnull=True, discussion_reply__isnull=True, moderation_case__isnull=False)
            ), name='notification_one_target'),
            models.CheckConstraint(condition=(models.Q(kind__in=[NotificationKind.NEW_NOTE, NotificationKind.NOTE_LIKE], note__isnull=False) | models.Q(kind=NotificationKind.NOTE_COMMENT, note_comment__isnull=False) | models.Q(kind=NotificationKind.DISCUSSION_REPLY, discussion_reply__isnull=False) | models.Q(kind=NotificationKind.MODERATION_UPDATE, moderation_case__isnull=False)), name='notification_kind_target'),
            models.CheckConstraint(condition=models.Q(actor__isnull=True) | ~models.Q(actor=models.F('recipient')), name='notification_not_self'),
        ]
