import json
from io import StringIO

from django.core.management import call_command
from django.test import Client, TestCase
from django.utils import timezone

from accounts.models import AccountStatus, User
from accounts.services import create_access_token
from academics.management.commands.seed_bangladesh_academics import (
    LEGACY_BUET_COURSES, LEGACY_BUET_DEPARTMENTS,
)

from .models import AcademicDepartment, Course, Discipline, Subject, University


class AcademicDirectoryTests(TestCase):
    def setUp(self):
        self.client = Client(enforce_csrf_checks=True)
        self.admin = User.objects.create_superuser('admin@example.com', 'ExamplePassword123!')
        self.student = User.objects.create_user(
            'student@example.com', 'ExamplePassword123!',
            status=AccountStatus.ACTIVE, email_verified_at=timezone.now(),
        )
        self.university = University.objects.create(code='BUBT', name='Bangladesh University of Business and Technology')
        self.discipline = Discipline.objects.create(code='CSE', name='Computer Science and Engineering')
        self.department = AcademicDepartment.objects.create(
            university=self.university, discipline=self.discipline,
            code='CSE', name='Department of Computer Science and Engineering',
        )
        self.subject = Subject.objects.create(slug='algorithms', name='Algorithms')
        self.course = Course.objects.create(department=self.department, subject=self.subject, code='CSE220', name='Data Structures')

    def url(self, resource, item=None):
        return f'/api/v1/academics/{resource}/' + (f'{item.id}/' if item is not None else '')

    def test_bangladesh_seed_is_repeatable_and_courses_match_departments(self):
        output = StringIO()
        call_command('seed_bangladesh_academics', stdout=output)
        self.assertEqual(AcademicDepartment.objects.count(), 10)
        self.assertEqual(Subject.objects.count(), 18)  # Includes the test's existing Algorithms subject.
        self.assertEqual(Course.objects.count(), 21)  # Includes the test's existing CSE220 course.
        first_counts = (University.objects.count(), Discipline.objects.count(), AcademicDepartment.objects.count(), Subject.objects.count(), Course.objects.count())
        call_command('seed_bangladesh_academics', stdout=output)
        self.assertEqual(first_counts, (University.objects.count(), Discipline.objects.count(), AcademicDepartment.objects.count(), Subject.objects.count(), Course.objects.count()))
        course = Course.objects.get(department__university__code='DU', department__code='CSE', code='CSE2201')
        self.assertEqual(course.subject.slug, 'database-systems')
        self.assertEqual(course.name, 'Database Management System')
        self.assertTrue(University.objects.filter(code='BUBT').exists())
        self.assertFalse(University.objects.filter(code='BUET').exists())

    def write(self, method, path, data, user=None):
        headers = {'HTTP_AUTHORIZATION': 'Bearer ' + create_access_token(user)} if user else {}
        return getattr(self.client, method)(path, data=json.dumps(data), content_type='application/json', **headers)

    def test_public_directory_and_cascading_filters(self):
        response = self.client.get(self.url('universities'))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['results'][0]['code'], 'BUBT')
        response = self.client.get(self.url('departments'), {'university': str(self.university.id)})
        self.assertEqual(response.json()['count'], 1)
        self.assertEqual(response.json()['results'][0]['discipline']['code'], 'CSE')
        response = self.client.get(self.url('courses'), {'department': str(self.department.id), 'subject': str(self.subject.id)})
        self.assertEqual(response.json()['count'], 1)
        self.assertEqual(response.json()['results'][0]['university']['code'], 'BUBT')
        self.assertEqual(self.client.get(self.url('courses'), {'university': str(self.university.id)}).json()['count'], 1)
        self.assertEqual(self.client.get(self.url('subjects'), {'q': 'algo'}).json()['count'], 1)
        self.assertEqual(self.client.get(self.url('courses'), {'q': 'CSE220'}).json()['count'], 1)
        self.assertEqual(self.client.get(self.url('courses'), {'offset': '1'}).json()['results'], [])
        self.assertEqual(self.client.get(self.url('courses', self.course)).json()['name'], 'Data Structures')

    def test_inactive_ancestors_hide_descendants_from_public_lookup(self):
        self.university.is_active = False
        self.university.save()
        self.assertEqual(self.client.get(self.url('universities')).json()['count'], 0)
        self.assertEqual(self.client.get(self.url('departments')).json()['count'], 0)
        self.assertEqual(self.client.get(self.url('courses')).json()['count'], 0)
        self.assertEqual(self.client.get(self.url('departments', self.department)).status_code, 404)
        self.assertEqual(self.client.get(self.url('courses', self.course)).status_code, 404)
        self.assertEqual(self.client.get(self.url('departments'), {'include_inactive': 'true'}).status_code, 401)
        response = self.client.get(self.url('departments') + '?include_inactive=true', HTTP_AUTHORIZATION='Bearer ' + create_access_token(self.admin))
        self.assertEqual(response.json()['count'], 1)

    def test_admin_create_update_and_unique_codes(self):
        response = self.write('post', self.url('universities'), {'code': ' du ', 'name': ' University of Dhaka '}, self.admin)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()['code'], 'DU')
        du = University.objects.get(code='DU')
        response = self.write('patch', self.url('universities', du), {'name': 'University of Dhaka', 'is_active': False}, self.admin)
        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.json()['is_active'])
        self.assertEqual(self.client.get(self.url('universities', du)).status_code, 404)
        self.assertEqual(self.write('post', self.url('universities'), {'code': 'bubt', 'name': 'Duplicate'}, self.admin).status_code, 409)
        self.assertEqual(self.write('post', self.url('subjects'), {'slug': ' linear-algebra ', 'name': 'Linear Algebra'}, self.admin).json()['slug'], 'linear-algebra')

    def test_admin_can_create_department_and_course_with_active_parents(self):
        department = self.write('post', self.url('departments'), {
            'university_id': str(self.university.id), 'discipline_id': str(self.discipline.id),
            'code': 'EEE', 'name': 'Electrical Engineering',
        }, self.admin)
        self.assertEqual(department.status_code, 201)
        course = self.write('post', self.url('courses'), {
            'department_id': department.json()['id'], 'subject_id': str(self.subject.id),
            'code': 'EEE101', 'name': 'Introduction to Circuits',
        }, self.admin)
        self.assertEqual(course.status_code, 201)
        self.assertEqual(course.json()['department']['code'], 'EEE')
        self.university.is_active = False
        self.university.save()
        self.assertEqual(self.write('post', self.url('courses'), {
            'department_id': department.json()['id'], 'subject_id': str(self.subject.id),
            'code': 'EEE102', 'name': 'Another Course',
        }, self.admin).status_code, 400)

    def test_writes_require_admin_and_reject_invalid_data(self):
        payload = {'code': 'RU', 'name': 'Rajshahi University'}
        self.assertEqual(self.write('post', self.url('universities'), payload).status_code, 401)
        self.assertEqual(self.write('post', self.url('universities'), payload, self.student).status_code, 403)
        self.assertEqual(self.write('patch', self.url('universities', self.university), {'name': 'Changed'}, self.student).status_code, 403)
        self.assertEqual(self.write('post', self.url('universities'), {'code': 'BAD CODE', 'name': 'Bad'}, self.admin).status_code, 400)
        self.assertEqual(self.write('post', self.url('universities'), {'code': 'RU'}, self.admin).status_code, 400)
        self.assertEqual(self.write('post', self.url('universities'), {'code': 'RU', 'name': 'Rajshahi', 'id': 'override'}, self.admin).status_code, 400)
        self.assertEqual(self.write('patch', self.url('universities', self.university), {'is_active': 'false'}, self.admin).status_code, 400)
        self.assertEqual(self.write('post', self.url('courses'), {
            'department_id': 'not-a-uuid', 'subject_id': str(self.subject.id), 'code': 'X1', 'name': 'Bad',
        }, self.admin).status_code, 400)

    def test_query_validation_and_unknown_resources(self):
        self.assertEqual(self.client.get(self.url('universities'), {'limit': '101'}).status_code, 400)
        self.assertEqual(self.client.get(self.url('universities'), {'offset': '-1'}).status_code, 400)
        self.assertEqual(self.client.get(self.url('departments'), {'university': 'bad'}).status_code, 400)
        self.assertEqual(self.client.get(self.url('courses'), {'unknown': 'x'}).status_code, 400)
        self.assertEqual(self.client.get(self.url('nothing')).status_code, 404)

    def test_drf_transport_errors_and_public_authentication(self):
        invalid = self.client.get(self.url('universities'), HTTP_AUTHORIZATION='Bearer invalid')
        self.assertEqual(invalid.status_code, 401)
        self.assertEqual(set(invalid.json()), {'error'})
        self.assertEqual(invalid['Cache-Control'], 'no-store')
        unsupported = self.client.post(self.url('universities'), data='{}', content_type='text/plain', HTTP_AUTHORIZATION='Bearer ' + create_access_token(self.admin))
        self.assertEqual(unsupported.status_code, 415)
        self.assertEqual(set(unsupported.json()), {'error'})
        wrong_method = self.client.put(self.url('universities'), data='{}', content_type='application/json')
        self.assertEqual(wrong_method.status_code, 405)
        self.assertEqual(set(wrong_method.json()), {'error'})


class PreviousSeedReplacementTests(TestCase):
    def setUp(self):
        self.university = University.objects.create(
            code='BUET', name='Bangladesh University of Engineering and Technology',
        )
        departments = {}
        for code, name in LEGACY_BUET_DEPARTMENTS:
            discipline = Discipline.objects.create(code=code, name=name)
            departments[code] = AcademicDepartment.objects.create(
                university=self.university, discipline=discipline, code=code, name=name,
            )
        for department_code, code, name, subject_slug in LEGACY_BUET_COURSES:
            subject, _ = Subject.objects.get_or_create(slug=subject_slug, defaults={'name': subject_slug})
            Course.objects.create(department=departments[department_code], subject=subject, code=code, name=name)

    def test_untouched_previous_sample_is_replaced(self):
        call_command('seed_bangladesh_academics', stdout=StringIO())
        self.assertFalse(University.objects.filter(code='BUET').exists())
        self.assertEqual(University.objects.get(code='BUBT').name, 'Bangladesh University of Business and Technology')
        self.assertEqual(AcademicDepartment.objects.filter(university__code='BUBT').count(), 5)
        self.assertEqual(Course.objects.filter(department__university__code='BUBT').count(), 7)
        self.assertFalse(Discipline.objects.filter(code__in=['ARCH', 'ME']).exists())

    def test_edited_previous_sample_is_preserved(self):
        Course.objects.filter(department__university=self.university, code='CSE101').update(name='Edited by administrator')
        call_command('seed_bangladesh_academics', stdout=StringIO(), stderr=StringIO())
        self.assertTrue(University.objects.filter(code='BUET').exists())
        self.assertTrue(University.objects.filter(code='BUBT').exists())
