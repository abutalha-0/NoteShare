import json

from django.test import Client, TestCase
from django.utils import timezone

from accounts.models import AccountStatus, User
from accounts.services import create_access_token

from .models import DiscussionReply, DiscussionTopic


class DiscussionApiTests(TestCase):
    def setUp(self):
        self.client = Client()
        self.author = User.objects.create_user('discussion-author@example.com', 'Password123!', status=AccountStatus.ACTIVE, email_verified_at=timezone.now())
        self.reader = User.objects.create_user('discussion-reader@example.com', 'Password123!', status=AccountStatus.ACTIVE, email_verified_at=timezone.now())

    def auth(self, user):
        return {'HTTP_AUTHORIZATION': 'Bearer ' + create_access_token(user)}

    def send(self, method, path, data, user=None):
        return getattr(self.client, method)(path, json.dumps(data), content_type='application/json', **(self.auth(user) if user else {}))

    def test_topic_lifecycle_and_visibility(self):
        url = '/api/v1/discussions/'
        self.assertEqual(self.send('post', url, {'title': 'Indexing'}, None).status_code, 401)
        created = self.send('post', url, {'title': ' Indexing ', 'description': 'Discussion'}, self.author)
        self.assertEqual(created.status_code, 201, created.content)
        topic_id = created.json()['id']
        self.assertEqual(self.client.get(url).json()['count'], 1)
        self.assertEqual(self.client.get(url + '?q=index').json()['count'], 1)
        self.assertEqual(self.send('patch', url + topic_id + '/', {'title': 'Other'}, self.reader).status_code, 404)
        self.assertEqual(self.send('patch', url + topic_id + '/', {'title': 'Indexing methods'}, self.author).status_code, 200)
        self.assertEqual(self.client.post(url + topic_id + '/close/', **self.auth(self.author)).json()['status'], 'closed')
        self.assertEqual(self.send('patch', url + topic_id + '/', {'title': 'Again'}, self.author).status_code, 409)
        self.assertEqual(self.send('post', url + topic_id + '/replies/', {'body': 'Late'}, self.reader).status_code, 409)
        self.assertEqual(self.client.delete(url + topic_id + '/', **self.auth(self.author)).status_code, 200)
        self.assertEqual(self.client.get(url + topic_id + '/').status_code, 404)
        self.assertEqual(self.client.get(url + 'me/', **self.auth(self.author)).json()['count'], 0)

    def test_threaded_replies_and_placeholders(self):
        first = DiscussionTopic.objects.create(author=self.author, title='First')
        second = DiscussionTopic.objects.create(author=self.author, title='Second')
        base = f'/api/v1/discussions/{first.id}/replies/'
        parent = self.send('post', base, {'body': 'Parent'}, self.reader)
        self.assertEqual(parent.status_code, 201, parent.content)
        parent_id = parent.json()['id']
        cross = self.send('post', f'/api/v1/discussions/{second.id}/replies/', {'body': 'Wrong', 'parent_reply_id': parent_id}, self.author)
        self.assertEqual(cross.status_code, 400)
        child = self.send('post', base, {'body': 'Child', 'parent_reply_id': parent_id}, self.author)
        self.assertEqual(child.status_code, 201, child.content)
        self.assertEqual(child.json()['parent_reply_id'], parent_id)
        self.assertEqual(self.send('patch', base + parent_id + '/', {'body': 'Edited'}, self.author).status_code, 404)
        self.assertEqual(self.client.delete(base + parent_id + '/', **self.auth(self.reader)).status_code, 200)
        listing = self.client.get(base).json()['results']
        self.assertEqual(listing[0]['state'], 'deleted')
        self.assertIsNone(listing[0]['body'])
        self.assertEqual(listing[1]['parent_reply_id'], parent_id)
        DiscussionReply.objects.filter(pk=child.json()['id']).update(moderation_hidden_at=timezone.now())
        self.assertEqual(self.client.get(base).json()['results'][1]['state'], 'moderated')

    def test_hidden_topic_and_parameter_validation(self):
        topic = DiscussionTopic.objects.create(author=self.author, title='Hidden', moderation_hidden_at=timezone.now())
        base = '/api/v1/discussions/'
        self.assertEqual(self.client.get(base).json()['count'], 0)
        self.assertEqual(self.client.get(f'{base}{topic.id}/').status_code, 404)
        self.assertEqual(self.client.get(base + '?limit=0').status_code, 400)
        self.assertEqual(self.client.get(base + '?unknown=x').status_code, 400)
