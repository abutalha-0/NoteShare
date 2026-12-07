"""Add a small, repeatable Bangladesh university directory for local MVP use."""

from django.core.management.base import BaseCommand
from django.db import transaction

from academics.models import AcademicDepartment, Course, Discipline, Subject, University


UNIVERSITIES = (
    ('BUET', 'Bangladesh University of Engineering and Technology'),
    ('DU', 'University of Dhaka'),
)

DISCIPLINES = (
    ('CSE', 'Computer Science and Engineering'),
    ('EEE', 'Electrical and Electronic Engineering'),
    ('CE', 'Civil Engineering'),
    ('ME', 'Mechanical Engineering'),
    ('ARCH', 'Architecture'),
    ('MATH', 'Mathematics'),
    ('PHYS', 'Physics'),
    ('STAT', 'Statistics'),
    ('ECON', 'Economics'),
)

DEPARTMENTS = (
    ('BUET', 'CSE', 'Computer Science and Engineering'),
    ('BUET', 'EEE', 'Electrical and Electronic Engineering'),
    ('BUET', 'CE', 'Civil Engineering'),
    ('BUET', 'ME', 'Mechanical Engineering'),
    ('BUET', 'ARCH', 'Architecture'),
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
    ('BUET', 'CSE', 'CSE101', 'Structured Programming Language', 'structured-programming'),
    ('BUET', 'CSE', 'CSE105', 'Data Structures and Algorithms I', 'data-structures-algorithms'),
    ('BUET', 'CSE', 'CSE107', 'Object Oriented Programming Language', 'object-oriented-programming'),
    ('BUET', 'EEE', 'EEE101', 'Electrical Circuit 1', 'electrical-circuits'),
    ('BUET', 'EEE', 'EEE105', 'Electrical Circuits II', 'electrical-circuits'),
    ('BUET', 'EEE', 'EEE211', 'Continuous Signals and Linear Systems', 'signals-systems'),
    ('BUET', 'EEE', 'EEE411', 'Power System II', 'power-systems'),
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


class Command(BaseCommand):
    help = 'Seed a small Bangladesh university directory for the local MVP.'

    @transaction.atomic
    def handle(self, *args, **options):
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
