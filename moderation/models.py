"""Reports, single active cases, and auditable moderation decisions."""

import uuid

from django.conf import settings
from django.db import models
from django.utils import timezone

TARGETS = ('note', 'note_comment', 'discussion_topic', 'discussion_reply', 'profile_user')


def one_target_check():
    condition = models.Q()
    for target in TARGETS:
        clause = models.Q(**{f'{target}__isnull': False})
        for other in TARGETS:
            if other != target:
                clause &= models.Q(**{f'{other}__isnull': True})
        condition |= clause
    return condition


class CaseStatus(models.TextChoices):
    OPEN = 'open', 'Open'
    REVIEWING = 'reviewing', 'Reviewing'
    RESOLVED = 'resolved', 'Resolved'


class ReportReason(models.TextChoices):
    INACCURATE = 'inaccurate', 'Inaccurate'
    COPYRIGHT = 'copyright', 'Copyright'
    SPAM = 'spam', 'Spam'
    OFF_TOPIC = 'off_topic', 'Off topic'
    HARASSMENT = 'harassment', 'Harassment'
    PRIVACY = 'privacy', 'Privacy'
    OTHER = 'other', 'Other'


class ActionKind(models.TextChoices):
    BEGIN_REVIEW = 'begin_review', 'Begin review'
    DISMISS = 'dismiss', 'Dismiss'
    HIDE_CONTENT = 'hide_content', 'Hide content'
    RESTORE_CONTENT = 'restore_content', 'Restore content'
    SUSPEND_ACCOUNT = 'suspend_account', 'Suspend account'
    REOPEN = 'reopen', 'Reopen'


class ModerationCase(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    note = models.ForeignKey('notes.Note', on_delete=models.PROTECT, null=True, blank=True, db_column='note_id')
    note_comment = models.ForeignKey('notes.NoteComment', on_delete=models.PROTECT, null=True, blank=True, db_column='note_comment_id')
    discussion_topic = models.ForeignKey('discussions.DiscussionTopic', on_delete=models.PROTECT, null=True, blank=True, db_column='discussion_topic_id')
    discussion_reply = models.ForeignKey('discussions.DiscussionReply', on_delete=models.PROTECT, null=True, blank=True, db_column='discussion_reply_id')
    profile_user = models.ForeignKey('profiles.Profile', on_delete=models.PROTECT, null=True, blank=True, db_column='profile_user_id')
    status = models.CharField(max_length=9, choices=CaseStatus.choices, default=CaseStatus.OPEN)
    active_target_key = models.CharField(max_length=60, null=True, blank=True, unique=True)
    opened_at = models.DateTimeField(default=timezone.now, editable=False)
    updated_at = models.DateTimeField(auto_now=True)
    resolved_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'moderation_cases'
        indexes = [models.Index(fields=['status', 'opened_at'], name='mod_cases_status_date_idx')]
        constraints = [
            models.CheckConstraint(condition=one_target_check(), name='moderation_case_one_target'),
            models.CheckConstraint(condition=models.Q(status__in=CaseStatus.values), name='mod_case_status_valid'),
            models.CheckConstraint(condition=(models.Q(status=CaseStatus.RESOLVED, resolved_at__isnull=False, active_target_key__isnull=True) | models.Q(status__in=[CaseStatus.OPEN, CaseStatus.REVIEWING], resolved_at__isnull=True, active_target_key__isnull=False)), name='mod_case_state_valid'),
        ]

    def target(self):
        return next((name, getattr(self, f'{name}_id')) for name in TARGETS if getattr(self, f'{name}_id'))

    def save(self, *args, **kwargs):
        targets = [(name, getattr(self, f'{name}_id')) for name in TARGETS if getattr(self, f'{name}_id')]
        if len(targets) != 1:
            raise ValueError('A moderation case requires exactly one target.')
        self.active_target_key = f'{targets[0][0]}:{targets[0][1]}' if self.status != CaseStatus.RESOLVED else None
        super().save(*args, **kwargs)


class Report(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    case = models.ForeignKey(ModerationCase, on_delete=models.PROTECT, related_name='reports', db_column='case_id')
    reporter = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, db_column='reporter_id')
    reason = models.CharField(max_length=11, choices=ReportReason.choices)
    details = models.TextField(null=True, blank=True)
    created_at = models.DateTimeField(default=timezone.now, editable=False)

    class Meta:
        db_table = 'reports'
        indexes = [models.Index(fields=['reporter', 'created_at'], name='reports_reporter_date_idx')]
        constraints = [models.UniqueConstraint(fields=['case', 'reporter'], name='reports_case_reporter_uniq'), models.CheckConstraint(condition=models.Q(reason__in=ReportReason.values), name='reports_reason_valid')]


class ModerationAction(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    case = models.ForeignKey(ModerationCase, on_delete=models.PROTECT, related_name='actions', db_column='case_id')
    moderator = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name='moderation_actions', db_column='moderator_id')
    affected_user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, null=True, blank=True, related_name='moderation_actions_received', db_column='affected_user_id')
    kind = models.CharField(max_length=16, choices=ActionKind.choices)
    explanation = models.TextField()
    created_at = models.DateTimeField(default=timezone.now, editable=False)

    class Meta:
        db_table = 'moderation_actions'
        indexes = [models.Index(fields=['case', 'created_at'], name='mod_actions_case_date_idx'), models.Index(fields=['moderator', 'created_at'], name='mod_actions_mod_date_idx')]
        constraints = [models.CheckConstraint(condition=models.Q(kind__in=ActionKind.values), name='mod_action_kind_valid'), models.CheckConstraint(condition=~models.Q(kind=ActionKind.SUSPEND_ACCOUNT) | models.Q(affected_user__isnull=False), name='mod_action_suspension_user')]
