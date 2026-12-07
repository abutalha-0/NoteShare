"""Case creation and moderator decisions in database transactions."""

import uuid

from django.db import IntegrityError, transaction
from django.utils import timezone

from accounts.models import AccountRole, AccountStatus, UserRole
from discussions.models import DiscussionReply, DiscussionTopic
from notes.models import Note, NoteComment, NoteStatus
from profiles.models import Profile

from .models import ActionKind, CaseStatus, ModerationAction, ModerationCase, Report, ReportReason, TARGETS

TARGET_MODELS = {'note': Note, 'note_comment': NoteComment, 'discussion_topic': DiscussionTopic, 'discussion_reply': DiscussionReply, 'profile_user': Profile}


class ModerationError(Exception):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.status = status


def identifier(value):
    try:
        return uuid.UUID(str(value))
    except (TypeError, ValueError, AttributeError) as exc:
        raise ModerationError('Invalid identifier.') from exc


def text(value, field, limit, required=True):
    if value is None and not required:
        return None
    if not isinstance(value, str):
        raise ModerationError(f'{field} must be text.')
    value = value.strip()
    if len(value) > limit or (required and not value):
        raise ModerationError(f'{field} must be between 1 and {limit} characters.')
    return value or None


def is_moderator(user):
    return user.is_active and UserRole.objects.filter(user=user, role__in=[AccountRole.MODERATOR, AccountRole.ADMIN]).exists()


def require_moderator(user):
    if not is_moderator(user):
        raise ModerationError('Moderator access required.', 403)


def target_owner(kind, target):
    if kind == 'note':
        return target.publisher
    if kind == 'profile_user':
        return target.user
    return target.author


def find_target(kind, target_id):
    if kind not in TARGETS:
        raise ModerationError('Invalid target type.')
    target = TARGET_MODELS[kind].objects.filter(pk=identifier(target_id)).first()
    if target is None:
        raise ModerationError('Target not found.', 404)
    if kind == 'note' and (target.status != NoteStatus.PUBLISHED or target.deleted_at):
        raise ModerationError('Target not found.', 404)
    if kind == 'note_comment' and (target.deleted_at or target.note.status != NoteStatus.PUBLISHED or target.note.deleted_at):
        raise ModerationError('Target not found.', 404)
    if kind == 'discussion_topic' and target.deleted_at:
        raise ModerationError('Target not found.', 404)
    if kind == 'discussion_reply' and (target.deleted_at or target.topic.deleted_at):
        raise ModerationError('Target not found.', 404)
    return target


def submit_report(user, data):
    if not isinstance(data, dict) or set(data) - {'target_type', 'target_id', 'reason', 'details'} or not {'target_type', 'target_id', 'reason'} <= set(data):
        raise ModerationError('target_type, target_id, and reason are required.')
    kind = data['target_type']
    reason = data['reason']
    if reason not in ReportReason.values:
        raise ModerationError('Invalid report reason.')
    details = text(data.get('details'), 'details', 5000, required=False)
    target = find_target(kind, data['target_id'])
    if target_owner(kind, target).pk == user.pk:
        raise ModerationError('You cannot report your own content.')
    key = f'{kind}:{target.pk}'
    with transaction.atomic():
        case = ModerationCase.objects.select_for_update().filter(active_target_key=key).first()
        if case is None:
            try:
                with transaction.atomic():
                    case = ModerationCase.objects.create(**{kind: target})
            except IntegrityError:
                case = ModerationCase.objects.select_for_update().get(active_target_key=key)
        if Report.objects.filter(case=case, reporter=user).exists():
            raise ModerationError('You already reported this content in the active case.', 409)
        report = Report.objects.create(case=case, reporter=user, reason=reason, details=details)
    return report


def serialize_case(case, include_reports=False):
    kind, target_id = case.target()
    target = TARGET_MODELS[kind].objects.filter(pk=target_id).first()
    label = (getattr(target, 'title', None) or getattr(target, 'body', None) or getattr(target, 'display_name', None) or kind.replace('_', ' '))[:120]
    result = {'id': str(case.id), 'target_type': kind, 'target_id': str(target_id), 'target_label': label, 'status': case.status, 'report_count': case.reports.count(), 'opened_at': case.opened_at.isoformat(), 'updated_at': case.updated_at.isoformat(), 'resolved_at': case.resolved_at.isoformat() if case.resolved_at else None}
    if include_reports:
        result['reports'] = [{'id': str(report.id), 'reporter_id': str(report.reporter_id), 'reason': report.reason, 'details': report.details, 'created_at': report.created_at.isoformat()} for report in case.reports.order_by('created_at')]
        result['actions'] = [{'id': str(action.id), 'kind': action.kind, 'moderator_id': str(action.moderator_id), 'affected_user_id': str(action.affected_user_id) if action.affected_user_id else None, 'explanation': action.explanation, 'created_at': action.created_at.isoformat()} for action in case.actions.order_by('created_at')]
    return result


def apply_action(user, case_id, data):
    require_moderator(user)
    if not isinstance(data, dict) or set(data) - {'kind', 'explanation'} or 'kind' not in data or 'explanation' not in data:
        raise ModerationError('kind and explanation are required.')
    kind = data['kind']
    if kind not in ActionKind.values:
        raise ModerationError('Invalid action kind.')
    explanation = text(data['explanation'], 'explanation', 5000)
    with transaction.atomic():
        case = ModerationCase.objects.select_for_update().filter(pk=identifier(case_id)).first()
        if case is None:
            raise ModerationError('Case not found.', 404)
        target_kind, target_id = case.target()
        target = TARGET_MODELS[target_kind].objects.select_for_update().get(pk=target_id)
        if kind == ActionKind.REOPEN:
            if case.status != CaseStatus.RESOLVED:
                raise ModerationError('Only resolved cases can be reopened.', 409)
            if ModerationCase.objects.filter(active_target_key=f'{target_kind}:{target_id}').exclude(pk=case.pk).exists():
                raise ModerationError('A newer active case already exists.', 409)
            case.status, case.resolved_at = CaseStatus.OPEN, None
        else:
            if case.status == CaseStatus.RESOLVED:
                raise ModerationError('This case is resolved.', 409)
            if kind == ActionKind.BEGIN_REVIEW:
                if case.status != CaseStatus.OPEN:
                    raise ModerationError('Case is already under review.', 409)
                case.status = CaseStatus.REVIEWING
            elif kind in {ActionKind.DISMISS, ActionKind.HIDE_CONTENT, ActionKind.RESTORE_CONTENT, ActionKind.SUSPEND_ACCOUNT}:
                if kind in {ActionKind.HIDE_CONTENT, ActionKind.RESTORE_CONTENT}:
                    target.moderation_hidden_at = timezone.now() if kind == ActionKind.HIDE_CONTENT else None
                    target.save(update_fields=['moderation_hidden_at', 'updated_at'])
                case.status, case.resolved_at = CaseStatus.RESOLVED, timezone.now()
        affected_user = target_owner(target_kind, target) if kind == ActionKind.SUSPEND_ACCOUNT else None
        if affected_user:
            affected_user.status = AccountStatus.SUSPENDED
            affected_user.save(update_fields=['status', 'updated_at'])
        case.save()
        ModerationAction.objects.create(case=case, moderator=user, affected_user=affected_user, kind=kind, explanation=explanation)
        from notifications.services import moderation_updated
        moderation_updated(case, user, target_owner(target_kind, target))
    return serialize_case(case, include_reports=True)
