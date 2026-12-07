"""Populate the four named local demo accounts without changing other users."""

from pathlib import Path

from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from accounts.models import AccountStatus, User
from academics.models import AcademicDepartment, Course, University
from demo_data.content import COMMENTS, EXTRA_NOTES, LIKES, PEOPLE, REPLIES, SAVES
from discussions.models import DiscussionReply, DiscussionTopic
from notes.comments import create_comment
from notes.models import Note, NoteComment, NotePdfAsset, NoteStatus
from notes.services import create_note, delete_file_safely, set_like, set_saved, upload_pdf
from profiles.models import Profile, ProfileInterest


PDF_DIR = Path(__file__).resolve().parents[3] / 'demo_data' / 'pdfs'


class Command(BaseCommand):
    help = 'Add fictional notes and activity to the four named demo accounts; leave all other users untouched.'

    def handle(self, *args, **options):
        users = {}
        for email, person in PEOPLE.items():
            user = User.objects.select_related('profile').filter(email=email).first()
            if (user is None or not hasattr(user, 'profile')
                    or user.profile.display_name != person['name']
                    or user.status != AccountStatus.ACTIVE or user.email_verified_at is None):
                raise CommandError(f'Demo account is missing, inactive, or does not match: {person["name"]}.')
            users[email] = user

        for email, person in PEOPLE.items():
            for note_data in (person['note'], *EXTRA_NOTES[email]):
                if not (PDF_DIR / note_data['pdf']).is_file():
                    raise CommandError(f'Missing demo PDF: {note_data["pdf"]}.')

        created_files = []
        counts = {'profiles': 0, 'notes': 0, 'discussions': 0, 'replies': 0, 'comments': 0, 'likes': 0, 'saves': 0}
        try:
            with transaction.atomic():
                for email, person in PEOPLE.items():
                    profile = users[email].profile
                    changed = []
                    if not profile.bio:
                        profile.bio = person['bio']
                        changed.append('bio')
                    if profile.university_id is None and profile.department_id is None:
                        profile.university = University.objects.get(code=person['university'], is_active=True)
                        profile.department = AcademicDepartment.objects.get(
                            university=profile.university, code=person['department'], is_active=True,
                        )
                        changed.extend(('university', 'department'))
                    if changed:
                        profile.save(update_fields=[*changed, 'updated_at'])
                        counts['profiles'] += 1
                    if not profile.interests.exists():
                        ProfileInterest.objects.bulk_create([
                            ProfileInterest(profile=profile, position=position, label=label, label_normalized=label.casefold())
                            for position, label in enumerate(person['interests'], 1)
                        ])

                notes = {}
                topics = {}
                for email, person in PEOPLE.items():
                    user = users[email]
                    for index, note_data in enumerate((person['note'], *EXTRA_NOTES[email])):
                        course = Course.objects.select_related('department', 'subject').get(
                            department__university__code=person['university'],
                            department__code=person['department'], code=note_data['course'], is_active=True,
                        )
                        existing = Note.objects.filter(publisher=user, title=note_data['title']).first()
                        if existing is not None:
                            if (existing.status != NoteStatus.PUBLISHED or existing.deleted_at is not None
                                    or not NotePdfAsset.objects.filter(note=existing).exists()):
                                raise CommandError(f'A note with this demo title already exists but is incomplete: {note_data["title"]}.')
                            note = existing
                        else:
                            note = create_note(user, {
                                'department_id': str(course.department_id), 'subject_id': str(course.subject_id),
                                'course_id': str(course.id), 'kind': note_data['kind'],
                                'title': note_data['title'], 'short_description': note_data['short_description'],
                                'detail_description': note_data['detail_description'],
                            })
                            pdf_path = PDF_DIR / note_data['pdf']
                            upload = SimpleUploadedFile(pdf_path.name, pdf_path.read_bytes(), content_type='application/pdf')
                            asset = upload_pdf(user, note.id, upload)
                            created_files.append(asset.storage_key)
                            # Keep the excluded account untouched: publication can notify department peers.
                            note.status = NoteStatus.PUBLISHED
                            note.published_at = timezone.now()
                            note.save(update_fields=['status', 'published_at', 'updated_at'])
                            counts['notes'] += 1
                        if index == 0:
                            notes[email] = note

                    title, description = person['discussion']
                    topic, added = DiscussionTopic.objects.get_or_create(
                        author=user, title=title, defaults={'description': description},
                    )
                    topics[email] = topic
                    counts['discussions'] += added

                for actor_email, owner_email, body in REPLIES:
                    topic = topics[owner_email]
                    if not DiscussionReply.objects.filter(topic=topic, author=users[actor_email], body=body).exists():
                        from discussions.services import create_reply
                        create_reply(users[actor_email], topic.id, {'body': body})
                        counts['replies'] += 1

                for actor_email, owner_email, body in COMMENTS:
                    note = notes[owner_email]
                    if not NoteComment.objects.filter(note=note, author=users[actor_email], body=body).exists():
                        create_comment(users[actor_email], note.id, {'body': body})
                        counts['comments'] += 1

                for actor_email, owner_email in LIKES:
                    note = notes[owner_email]
                    if not note.likes.filter(user=users[actor_email]).exists():
                        set_like(users[actor_email], note.id, True)
                        counts['likes'] += 1

                for actor_email, owner_email in SAVES:
                    note = notes[owner_email]
                    if not note.saved_by.filter(user=users[actor_email]).exists():
                        set_saved(users[actor_email], note.id, True)
                        counts['saves'] += 1
        except Exception:
            for key in created_files:
                delete_file_safely(key)
            raise

        self.stdout.write(self.style.SUCCESS(
            'Demo content ready: ' + ', '.join(f'{name} +{count}' for name, count in counts.items())
        ))
