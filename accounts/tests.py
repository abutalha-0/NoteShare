import json

from django.contrib.auth import authenticate, get_user_model
from django.test import TestCase
from django.utils import timezone

from profiles.models import Profile

from .models import AccountRole, AccountStatus, AuthSession, User, UserRole


class AuthenticationFlowTests(TestCase):
    def post_json(self, path, data):
        return self.client.post(path, data=json.dumps(data), content_type='application/json')

    def register(self, **changes):
        data = {
            'display_name': 'Student Example',
            'email': '  Student@Example.com ',
            'password': 'SecurePassphrase123!',
            **changes,
        }
        return self.post_json('/api/v1/auth/register/', data)

    def test_registration_creates_active_account_and_profile_then_login_works(self):
        response = self.register()
        self.assertEqual(response.status_code, 201)
        user = User.objects.get()
        self.assertEqual(user.email, 'student@example.com')
        self.assertEqual(user.status, AccountStatus.ACTIVE)
        self.assertIsNotNone(user.email_verified_at)
        self.assertEqual(Profile.objects.get(user=user).display_name, 'Student Example')
        self.assertEqual(list(UserRole.objects.values_list('role', flat=True)), [AccountRole.STUDENT])
        self.assertNotIn('SecurePassphrase123!', user.credential.password_hash)
        login = self.post_json('/api/v1/auth/login/', {'email': user.email, 'password': 'SecurePassphrase123!'})
        self.assertEqual(login.status_code, 200)
        credentials = login.json()
        me = self.client.get('/api/v1/auth/me/', HTTP_AUTHORIZATION='Bearer ' + credentials['access_token'])
        self.assertEqual(me.status_code, 200)
        self.assertEqual(me.json()['roles'], ['student'])
        public = self.client.get(f'/api/v1/profiles/{user.id}/')
        self.assertEqual(public.status_code, 200)
        self.assertEqual(public.json()['display_name'], 'Student Example')
        self.assertEqual(AuthSession.objects.count(), 1)
        self.assertNotEqual(AuthSession.objects.get().refresh_token_hash, credentials['refresh_token'])

    def test_refresh_rotates_and_logout_revokes_session(self):
        self.register()
        credentials = self.post_json('/api/v1/auth/login/', {'email': 'student@example.com', 'password': 'SecurePassphrase123!'}).json()
        rotated = self.post_json('/api/v1/auth/refresh/', {'refresh_token': credentials['refresh_token']})
        self.assertEqual(rotated.status_code, 200)
        self.assertEqual(self.post_json('/api/v1/auth/refresh/', {'refresh_token': credentials['refresh_token']}).status_code, 401)
        replacement = rotated.json()['refresh_token']
        self.assertEqual(self.post_json('/api/v1/auth/logout/', {'refresh_token': replacement}).status_code, 200)
        self.assertEqual(self.post_json('/api/v1/auth/refresh/', {'refresh_token': replacement}).status_code, 401)

    def test_registration_validation_is_atomic(self):
        for changes in ({'display_name': ''}, {'display_name': '\n'}, {'email': 'bad'}, {'password': 'short'}):
            with self.subTest(changes=changes):
                self.assertEqual(self.register(**changes).status_code, 400)
        self.assertEqual(User.objects.count(), 0)
        self.assertEqual(Profile.objects.count(), 0)
        self.assertEqual(self.register().status_code, 201)
        self.assertEqual(self.register(email='STUDENT@example.com').status_code, 409)
        self.assertEqual(User.objects.count(), 1)

    def test_suspended_account_cannot_login_or_refresh(self):
        self.register()
        credentials = self.post_json('/api/v1/auth/login/', {'email': 'student@example.com', 'password': 'SecurePassphrase123!'}).json()
        User.objects.update(status=AccountStatus.SUSPENDED)
        self.assertEqual(self.post_json('/api/v1/auth/login/', {'email': 'student@example.com', 'password': 'SecurePassphrase123!'}).status_code, 403)
        self.assertEqual(self.post_json('/api/v1/auth/refresh/', {'refresh_token': credentials['refresh_token']}).status_code, 401)

    def test_user_model_normalizes_email_and_uses_external_credential(self):
        self.assertIs(get_user_model(), User)
        user = User.objects.create_user(' Upper@Example.com ', 'SecurePassphrase123!')
        self.assertEqual(user.email, 'upper@example.com')
        self.assertNotIn('password', [field.name for field in User._meta.local_fields])
        self.assertTrue(user.check_password('SecurePassphrase123!'))
        self.assertIsNone(authenticate(email=user.email, password='SecurePassphrase123!'))
        user.status = AccountStatus.ACTIVE
        user.email_verified_at = timezone.now()
        user.save()
        self.assertEqual(authenticate(email=user.email, password='SecurePassphrase123!'), user)

    def test_drf_parsing_serializers_and_error_contract(self):
        path = '/api/v1/auth/logout/'
        cases = [
            (b'{', 'application/json', 400),
            (b'[]', 'application/json', 400),
            (b' ' * 16385, 'application/json', 413),
            (b'{}', 'text/plain', 415),
        ]
        for payload, content_type, expected_status in cases:
            with self.subTest(payload=payload[:20], content_type=content_type):
                response = self.client.post(path, data=payload, content_type=content_type)
                self.assertEqual(response.status_code, expected_status)
                self.assertEqual(set(response.json()), {'error'})
                self.assertEqual(response['Cache-Control'], 'no-store')
        self.assertEqual(self.client.post(path, data=b' ' * 16382 + b'{}', content_type='application/json').status_code, 200)
        missing = self.post_json('/api/v1/auth/register/', {'email': 'student@example.com', 'password': 'SecurePassphrase123!'})
        self.assertEqual(missing.status_code, 400)
        self.assertIn('display_name', missing.json()['error'])
        self.assertEqual(self.client.get('/api/v1/auth/register/').status_code, 405)
        self.assertEqual(self.client.get('/api/v1/auth/me/').status_code, 401)
        self.assertEqual(self.client.get('/api/v1/auth/me/', HTTP_AUTHORIZATION='Bearer invalid').status_code, 401)
        unauthorized = self.client.get('/api/v1/auth/me/', HTTP_AUTHORIZATION='Basic abc')
        self.assertEqual(unauthorized['WWW-Authenticate'], 'Bearer')

    def test_verification_and_reset_routes_are_not_part_of_mvp(self):
        for path in ('verify-email/', 'resend-verification/', 'password-reset/request/', 'password-reset/confirm/'):
            with self.subTest(path=path):
                self.assertEqual(self.post_json('/api/v1/auth/' + path, {}).status_code, 404)

    def test_superuser_role_and_csrf_exempt_bearer_api(self):
        user = User.objects.create_superuser('admin@example.com', 'SecurePassphrase123!')
        self.assertTrue(user.is_active)
        self.assertTrue(user.is_staff)
        self.assertTrue(user.is_superuser)
        client = self.client_class(enforce_csrf_checks=True)
        response = client.post('/api/v1/auth/login/', data=json.dumps({'email': user.email, 'password': 'SecurePassphrase123!'}), content_type='application/json')
        self.assertEqual(response.status_code, 200)
