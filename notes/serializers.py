"""Public and owner note wire representations."""

from django.urls import reverse

from .queries import viewer_states


def card(note, liked=False, saved=False):
    profile = getattr(note.publisher, 'profile', None)
    return {
        'id': str(note.id),
        'title': note.title,
        'short_description': note.short_description,
        'kind': note.kind,
        'published_at': note.published_at.isoformat() if note.published_at else None,
        'subject': {'id': str(note.subject_id), 'name': note.subject.name, 'slug': note.subject.slug},
        'department': {'id': str(note.department_id), 'code': note.department.code, 'name': note.department.name},
        'university': {'id': str(note.department.university_id), 'code': note.department.university.code, 'name': note.department.university.name},
        'publisher': {'id': str(note.publisher_id), 'display_name': profile.display_name if profile and profile.display_name else 'Fieldnotes member'},
        'like_count': note.like_count if hasattr(note, 'like_count') else note.likes.count(),
        'liked': liked,
        'saved': saved,
    }


def detail(note, user=None):
    liked, saved = viewer_states(user, [note])
    data = card(note, note.id in liked, note.id in saved)
    data.update({
        'detail_description': note.detail_description,
        'course': {'id': str(note.course_id), 'code': note.course.code, 'name': note.course.name} if note.course_id else None,
        'resources': [{'id': str(resource.id), 'position': resource.position, 'label': resource.label, 'url': resource.url} for resource in note.resources.all()],
        'pdf': {'url': reverse('note_pdf', kwargs={'note_id': note.id}), 'filename': note.pdf_asset.original_filename, 'page_count': note.pdf_asset.page_count} if hasattr(note, 'pdf_asset') else None,
        'created_at': note.created_at.isoformat(),
        'updated_at': note.updated_at.isoformat(),
    })
    if user is not None and note.publisher_id == user.id:
        data['owner'] = {'status': note.status, 'moderation_hidden': note.moderation_hidden_at is not None}
    return data


def comment(comment):
    unavailable = comment.deleted_at is not None or comment.moderation_hidden_at is not None
    profile = getattr(comment.author, 'profile', None) if not unavailable else None
    return {
        'id': str(comment.id),
        'parent_comment_id': str(comment.parent_comment_id) if comment.parent_comment_id else None,
        'body': None if unavailable else comment.body,
        'author': None if unavailable else {
            'id': str(comment.author_id),
            'display_name': profile.display_name if profile and profile.display_name else 'Fieldnotes member',
        },
        'state': 'moderated' if comment.moderation_hidden_at else 'deleted' if comment.deleted_at else 'visible',
        'created_at': comment.created_at.isoformat(),
        'updated_at': comment.updated_at.isoformat(),
    }
