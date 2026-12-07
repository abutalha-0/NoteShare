"""Owner and public profile wire representations."""

from django.urls import reverse

from .services import PRIVACY_FIELDS


def academic_reference(item):
    if item is None:
        return None
    return {'id': str(item.id), 'code': item.code, 'name': item.name}


def serialize(profile, owner=False):
    data = {
        'user_id': str(profile.user_id),
        'display_name': profile.display_name or 'Fieldnotes member',
        'joined_at': profile.user.created_at.isoformat(),
        'avatar_url': None,
        'bio': None,
        'university': None,
        'department': None,
        'interests': [],
    }
    if profile.avatar_key and (owner or profile.show_avatar):
        data['avatar_url'] = reverse('own_profile_avatar' if owner else 'public_profile_avatar', kwargs={} if owner else {'user_id': profile.user_id})
    if owner or profile.show_bio:
        data['bio'] = profile.bio
    if owner or profile.show_university:
        data['university'] = academic_reference(profile.university)
    if owner or (profile.show_department and profile.show_university):
        data['department'] = academic_reference(profile.department)
    if owner or profile.show_interests:
        data['interests'] = [interest.label for interest in profile.interests.all()]
    if owner:
        data.update({
            'email': profile.user.email,
            'display_name': profile.display_name,
            'privacy': {field: getattr(profile, field) for field in PRIVACY_FIELDS},
            'moderation_hidden': profile.moderation_hidden_at is not None,
            'updated_at': profile.updated_at.isoformat(),
        })
    return data
