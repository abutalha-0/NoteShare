"""Add a small, repeatable Bangladesh university directory for local MVP use."""

from django.core.management.base import BaseCommand
from django.db import transaction

from academics.models import AcademicDepartment, Course, Discipline, Subject, University


UNIVERSITIES = (
    ('BUBT', 'Bangladesh University of Business and Technology'),
    ('DU', 'University of Dhaka'),
)

DISCIPLINES = (
    ('CSE', 'Computer Science and Engineering'),
    ('EEE', 'Electrical and Electronic Engineering'),
    ('CE', 'Civil Engineering'),
    ('TE', 'Textile Engineering'),
    ('DSE', 'Data Science and Engineering'),
    ('MATH', 'Mathematics'),
    ('PHYS', 'Physics'),
    ('STAT', 'Statistics'),
    ('ECON', 'Economics'),
)

DEPARTMENTS = (
    ('BUBT', 'CSE', 'Computer Science and Engineering'),
    ('BUBT', 'EEE', 'Electrical and Electronic Engineering'),
    ('BUBT', 'CE', 'Civil Engineering'),
    ('BUBT', 'TE', 'Textile Engineering'),
    ('BUBT', 'DSE', 'Data Science and Engineering'),
    ('DU', 'CSE', 'Computer Science and Engineering'),
    ('DU', 'MATH', 'Mathematics'),
    ('DU', 'PHYS', 'Physics'),
    ('DU', 'STAT', 'Statistics'),
    ('DU', 'ECON', 'Economics'),
)

SUBJECTS = (
    ('structured-programming', 'Structured Programming'),
    ('data-structures-algorithms', 'Data Structures and Algorithms'),
    ('object-oriented-programming', 'Object Oriented Programming'),
    ('discrete-mathematics', 'Discrete Mathematics'),
    ('computational-problem-solving', 'Computational Problem Solving'),
    ('database-systems', 'Database Systems'),
    ('algorithm-design', 'Algorithm Design'),
    ('software-engineering', 'Software Engineering'),
    ('computer-networks', 'Computer Networks'),
    ('electrical-circuits', 'Electrical Circuits'),
    ('signals-systems', 'Signals and Systems'),
    ('power-systems', 'Power Systems'),
    ('introductory-statistics', 'Introductory Statistics'),
    ('probability', 'Probability'),
    ('calculus', 'Calculus'),
    ('linear-algebra', 'Linear Algebra'),
    ('python-programming', 'Python Programming'),
)

# Course codes and titles follow the cited university catalogs. The University
# of Dhaka Statistics codes use hyphens where the PDF prints spaces, matching
# the directory API's code format.
COURSES = (
    ('BUBT', 'CSE', 'CSE111', 'Structured Programming Language', 'structured-programming'),
    ('BUBT', 'CSE', 'CSE121', 'Object Oriented Programming Language', 'object-oriented-programming'),
    ('BUBT', 'CSE', 'CSE231', 'Data Structures', 'data-structures-algorithms'),
    ('BUBT', 'EEE', 'EEE101', 'Electrical Circuits I', 'electrical-circuits'),
    ('BUBT', 'EEE', 'EEE103', 'Electrical Circuits II', 'electrical-circuits'),
    ('BUBT', 'EEE', 'EEE301', 'Continuous Signals and Linear Systems', 'signals-systems'),
    ('BUBT', 'EEE', 'EEE371', 'Power System II', 'power-systems'),
    ('DU', 'CSE', 'CSE1101', 'Discrete Mathematics', 'discrete-mathematics'),
    ('DU', 'CSE', 'CSE1103', 'Computational Problem Solving', 'computational-problem-solving'),
    ('DU', 'CSE', 'CSE1201', 'Structured Programming', 'structured-programming'),
    ('DU', 'CSE', 'CSE2101', 'Data Structures and Algorithms', 'data-structures-algorithms'),
    ('DU', 'CSE', 'CSE2201', 'Database Management System', 'database-systems'),
    ('DU', 'CSE', 'CSE2203', 'Design and Analysis of Algorithms', 'algorithm-design'),
    ('DU', 'CSE', 'CSE3101', 'Software Engineering', 'software-engineering'),
    ('DU', 'CSE', 'CSE3201', 'Computer Network', 'computer-networks'),
    ('DU', 'STAT', 'STAT-H-101', 'Introduction to Statistics', 'introductory-statistics'),
    ('DU', 'STAT', 'STAT-H-102', 'Probability and Probability Distributions', 'probability'),
    ('DU', 'STAT', 'STAT-H-105', 'Calculus', 'calculus'),
    ('DU', 'STAT', 'STAT-H-106', 'Linear Algebra', 'linear-algebra'),
    ('DU', 'STAT', 'STAT-H-108', 'Computing I (Programming with Python)', 'python-programming'),
)

# Only remove the previous sample when it is still untouched and unreferenced.
LEGACY_BUET_DEPARTMENTS = {
    ('ARCH', 'Architecture'), ('CE', 'Civil Engineering'),
    ('CSE', 'Computer Science and Engineering'),
    ('EEE', 'Electrical and Electronic Engineering'), ('ME', 'Mechanical Engineering'),
}
LEGACY_BUET_COURSES = {
    ('CSE', 'CSE101', 'Structured Programming Language', 'structured-programming'),
    ('CSE', 'CSE105', 'Data Structures and Algorithms I', 'data-structures-algorithms'),
    ('CSE', 'CSE107', 'Object Oriented Programming Language', 'object-oriented-programming'),
    ('EEE', 'EEE101', 'Electrical Circuit 1', 'electrical-circuits'),
    ('EEE', 'EEE105', 'Electrical Circuits II', 'electrical-circuits'),
    ('EEE', 'EEE211', 'Continuous Signals and Linear Systems', 'signals-systems'),
    ('EEE', 'EEE411', 'Power System II', 'power-systems'),
}


class Command(BaseCommand):
    help = 'Seed a small Bangladesh university directory for the local MVP.'

    def remove_previous_sample(self):
        university = University.objects.filter(
            code='BUET', name='Bangladesh University of Engineering and Technology',
        ).first()
        if university is None:
            return
        departments = AcademicDepartment.objects.filter(university=university)
        department_rows = set(departments.values_list('code', 'name', 'discipline__code', 'is_active'))
        course_rows = set(Course.objects.filter(department__university=university).values_list(
            'department__code', 'code', 'name', 'subject__slug', 'is_active',
        ))
        expected_departments = {(code, name, code, True) for code, name in LEGACY_BUET_DEPARTMENTS}
        expected_courses = {(*row, True) for row in LEGACY_BUET_COURSES}
        if (not university.is_active or department_rows != expected_departments
                or course_rows != expected_courses
                or university.profiles.exists() or departments.filter(profiles__isnull=False).exists()
                or departments.filter(notes__isnull=False).exists()):
            self.stderr.write('Kept BUET because its directory was edited or has user data.')
            return
        Course.objects.filter(department__university=university).delete()
        departments.delete()
        university.delete()
        for code, name in (('ARCH', 'Architecture'), ('ME', 'Mechanical Engineering')):
            discipline = Discipline.objects.filter(code=code, name=name).first()
            if discipline and not discipline.departments.exists():
                discipline.delete()

    @transaction.atomic
    def handle(self, *args, **options):
        self.remove_previous_sample()
        created = {'universities': 0, 'disciplines': 0, 'departments': 0, 'subjects': 0, 'courses': 0}
        universities = {}
        disciplines = {}
        departments = {}
        subjects = {}

        for code, name in UNIVERSITIES:
            universities[code], added = University.objects.get_or_create(code=code, defaults={'name': name})
            created['universities'] += added
        for code, name in DISCIPLINES:
            disciplines[code], added = Discipline.objects.get_or_create(code=code, defaults={'name': name})
            created['disciplines'] += added
        for university_code, code, name in DEPARTMENTS:
            departments[(university_code, code)], added = AcademicDepartment.objects.get_or_create(
                university=universities[university_code], code=code,
                defaults={'discipline': disciplines[code], 'name': name},
            )
            created['departments'] += added
        for slug, name in SUBJECTS:
            subjects[slug], added = Subject.objects.get_or_create(slug=slug, defaults={'name': name})
            created['subjects'] += added
        for university_code, department_code, code, name, subject_slug in COURSES:
            _, added = Course.objects.get_or_create(
                department=departments[(university_code, department_code)], code=code,
                defaults={'subject': subjects[subject_slug], 'name': name},
            )
            created['courses'] += added

        self.stdout.write(self.style.SUCCESS(
            'Bangladesh directory ready: ' + ', '.join(f'{name} +{count}' for name, count in created.items())
        ))
