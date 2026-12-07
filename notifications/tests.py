import json
import tempfile

from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.test import Client, TestCase, override_settings
from django.utils import timezone

from accounts.models import AccountStatus, User
from accounts.services import create_access_token
from academics.models import AcademicDepartment, Discipline, Subject, University
from discussions.models import DiscussionTopic
from notes.models import Note, NotePdfAsset, NoteStatus
from notes.services import publish_note
from profiles.models import Profile

from .models import Notification, NotificationKind


class NotificationApiTests(TestCase):
    def setUp(self):
        self.client = Client()
        self.publisher = self.user('publisher@notification.test')
        self.peer = self.user('peer@notification.test')
        self.outsider = self.user('outsider@notification.test')
        university = University.objects.create(code='NS', name='Notification School')
        discipline = Discipline.objects.create(code='CSE', name='Computer Science')
        self.department = AcademicDepartment.objects.create(university=university, discipline=discipline, code='CSE', name='Computer Science')
        other = AcademicDepartment.objects.create(university=university, discipline=discipline, code='EEE', name='Electrical Engineering')
        Profile.objects.update_or_create(user=self.publisher, defaults={'department': self.department})
        Profile.objects.update_or_create(user=self.peer, defaults={'department': self.department})
        Profile.objects.update_or_create(user=self.outsider, defaults={'department': other})
        self.subject = Subject.objects.create(slug='notification-test', name='Notification Test')

    def user(self, email):
        return User.objects.create_user(email, 'Password123!', status=AccountStatus.ACTIVE, email_verified_at=timezone.now())

    def auth(self, user):
        return {'HTTP_AUTHORIZATION': 'Bearer ' + create_access_token(user)}

    def post(self, path, data, user):
        return self.client.post(path, json.dumps(data), content_type='application/json', **self.auth(user))

    def test_publish_fanout_inbox_and_read_scope(self):
        with tempfile.TemporaryDirectory() as temp, override_settings(MEDIA_ROOT=temp):
            note = Note.objects.create(publisher=self.publisher, department=self.department, subject=self.subject, title='Algorithms', short_description='A long enough summary for publication.', kind='lecture_notes')
            key = default_storage.save('notes/test.pdf', ContentFile(b'%PDF-1.4\n'))
            NotePdfAsset.objects.create(note=note, storage_key=key, original_filename='test.pdf', byte_size=9, sha256='0' * 64)
            publish_note(self.publisher, note.id)
            self.assertEqual(Notification.objects.filter(kind=NotificationKind.NEW_NOTE, recipient=self.peer).count(), 1)
            self.assertFalse(Notification.objects.filter(recipient__in=[self.publisher, self.outsider]).exists())
            like_url = f'/api/v1/notes/{note.id}/like/'
            self.assertEqual(self.client.post(like_url, **self.auth(self.peer)).status_code, 200)
            self.assertEqual(self.client.post(like_url, **self.auth(self.peer)).status_code, 200)
            self.assertEqual(Notification.objects.filter(recipient=self.publisher, kind=NotificationKind.NOTE_LIKE).count(), 1)
            comment = self.post(f'/api/v1/notes/{note.id}/comments/', {'body': 'Helpful note'}, self.peer)
            self.assertEqual(comment.status_code, 201, comment.content)
            self.assertEqual(Notification.objects.filter(recipient=self.publisher, kind=NotificationKind.NOTE_COMMENT).count(), 1)
            inbox = self.client.get('/api/v1/notifications/', **self.auth(self.peer))
            self.assertEqual(inbox.status_code, 200, inbox.content)
            self.assertEqual(inbox.json()['unread_count'], 1)
            item = inbox.json()['results'][0]
            self.assertEqual(item['destination'], f'/notes/{note.id}')
            self.assertEqual(self.client.post(f"/api/v1/notifications/{item['id']}/read/", **self.auth(self.outsider)).status_code, 404)
            self.assertEqual(self.client.post(f"/api/v1/notifications/{item['id']}/read/", **self.auth(self.peer)).status_code, 200)
            self.assertEqual(self.client.get('/api/v1/notifications/?unread=true', **self.auth(self.peer)).json()['count'], 0)
            note.status = NoteStatus.ARCHIVED
            note.save(update_fields=['status'])
            self.assertIsNone(self.client.get('/api/v1/notifications/', **self.auth(self.peer)).json()['results'][0]['destination'])

    def test_discussion_reply_event_excludes_actor(self):
        topic = DiscussionTopic.objects.create(author=self.publisher, title='Graph theory')
        response = self.post(f'/api/v1/discussions/{topic.id}/replies/', {'body': 'A reply'}, self.peer)
        self.assertEqual(response.status_code, 201, response.content)
        self.assertEqual(Notification.objects.filter(recipient=self.publisher, kind=NotificationKind.DISCUSSION_REPLY).count(), 1)
        self.assertFalse(Notification.objects.filter(recipient=self.peer).exists())
        self.assertEqual(self.client.get('/api/v1/notifications/').status_code, 401)
