"""Discussion topic and reply wire representations."""


def author(user):
    profile = getattr(user, 'profile', None)
    return {'id': str(user.id), 'display_name': profile.display_name if profile and profile.display_name else 'Fieldnotes member'}


def topic(item):
    return {
        'id': str(item.id), 'title': item.title, 'description': item.description,
        'status': item.status, 'author': author(item.author),
        'reply_count': item.reply_count if hasattr(item, 'reply_count') else item.replies.filter(deleted_at__isnull=True, moderation_hidden_at__isnull=True).count(),
        'created_at': item.created_at.isoformat(), 'updated_at': item.updated_at.isoformat(),
        'closed_at': item.closed_at.isoformat() if item.closed_at else None,
    }


def reply(item):
    state = 'moderated' if item.moderation_hidden_at else 'deleted' if item.deleted_at else 'visible'
    return {
        'id': str(item.id), 'parent_reply_id': str(item.parent_reply_id) if item.parent_reply_id else None,
        'body': item.body if state == 'visible' else None,
        'author': author(item.author) if state == 'visible' else None,
        'state': state, 'created_at': item.created_at.isoformat(), 'updated_at': item.updated_at.isoformat(),
    }
