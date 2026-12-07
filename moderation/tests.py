import json

from django.db import IntegrityError, transaction
from django.test import Client, TestCase
from django.utils import timezone

from accounts.models import AccountRole, AccountStatus, User, UserRole
from accounts.services import create_access_token
from discussions.models import DiscussionTopic
from notifications.models import Notification, NotificationKind

from .models import ModerationCase, Report


class ModerationApiTests(TestCase):
    def setUp(self):
        self.client = Client()
        self.author = self.user('author@moderation.test')
        self.reporter = self.user('reporter@moderation.test')
        self.second = self.user('second@moderation.test')
        self.moderator = self.user('moderator@moderation.test')
        UserRole.objects.create(user=self.moderator, role=AccountRole.MODERATOR)
        self.topic = DiscussionTopic.objects.create(author=self.author, title='Review me')

    def user(self, email):
        return User.objects.create_user(email, 'Password123!', status=AccountStatus.ACTIVE, email_verified_at=timezone.now())

    def auth(self, user):
        return {'HTTP_AUTHORIZATION': 'Bearer ' + create_access_token(user)}

    def post(self, path, data, user):
        return self.client.post(path, json.dumps(data), content_type='application/json', **self.auth(user))

    def report(self, user):
        return self.post('/api/v1/moderation/reports/', {'target_type': 'discussion_topic', 'target_id': str(self.topic.id), 'reason': 'spam'}, user)

    def action(self, case_id, kind, user=None):
        return self.post(f'/api/v1/moderation/cases/{case_id}/actions/', {'kind': kind, 'explanation': 'Reviewed the content.'}, user or self.moderator)

    def test_shared_case_permissions_and_history(self):
        self.assertEqual(self.report(self.author).status_code, 400)
        first = self.report(self.reporter)
        self.assertEqual(first.status_code, 201, first.content)
        case_id = first.json()['case_id']
        self.assertEqual(self.client.get(f'/api/v1/moderation/cases/{case_id}/', **self.auth(self.moderator)).json()['target_label'], 'Review me')
        self.assertEqual(self.report(self.reporter).status_code, 409)
        self.assertEqual(self.report(self.second).json()['case_id'], case_id)
        self.assertEqual(Report.objects.filter(case_id=case_id).count(), 2)
        self.assertEqual(self.client.get('/api/v1/moderation/cases/', **self.auth(self.reporter)).status_code, 403)
        self.assertEqual(self.action(case_id, 'hide_content', self.reporter).status_code, 403)
        self.assertEqual(self.action(case_id, 'begin_review').json()['status'], 'reviewing')
        self.assertEqual(self.action(case_id, 'hide_content').json()['status'], 'resolved')
        self.assertEqual(Notification.objects.filter(recipient=self.reporter, kind=NotificationKind.MODERATION_UPDATE).count(), 2)
        self.topic.refresh_from_db()
        self.assertIsNotNone(self.topic.moderation_hidden_at)
        self.assertEqual(self.client.get(f'/api/v1/discussions/{self.topic.id}/').status_code, 404)
        self.assertEqual(self.action(case_id, 'dismiss').status_code, 409)
        next_case = self.report(self.second)
        self.assertEqual(next_case.status_code, 201, next_case.content)
        self.assertNotEqual(next_case.json()['case_id'], case_id)
        self.assertEqual(self.action(next_case.json()['case_id'], 'restore_content').json()['status'], 'resolved')
        self.topic.refresh_from_db()
        self.assertIsNone(self.topic.moderation_hidden_at)

    def test_unique_active_target_and_suspension(self):
        case = ModerationCase.objects.create(discussion_topic=self.topic)
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                ModerationCase.objects.create(discussion_topic=self.topic)
        response = self.action(str(case.id), 'suspend_account')
        self.assertEqual(response.status_code, 200, response.content)
        self.author.refresh_from_db()
        self.assertEqual(self.author.status, AccountStatus.SUSPENDED)
        self.assertEqual(response.json()['actions'][0]['affected_user_id'], str(self.author.id))
