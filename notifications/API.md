# Notifications API

All paths use `/api/v1/notifications/` and require an active, verified bearer token.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/` | Own inbox, `unread_count`, optional `unread=true|false`, pagination |
| POST | `/{notification_id}/read/` | Mark one owned item read, idempotently |

The inbox returns newest first. Each item has `kind`, `actor_id`, `target`, `message`, timestamps, and an access-checked `destination`. `destination` is `null` when the target is unavailable to the reader. The server chooses recipients when the event occurs:

- `new_note`: active, verified members whose profile department matches the published note, excluding the publisher.
- `note_like`: the note publisher on a newly created like, excluding self-likes.
- `note_comment`: the note publisher and parent-comment author, deduplicated, excluding the commenter.
- `discussion_reply`: the topic and parent-reply authors, deduplicated, excluding the replier.
- `moderation_update`: reporters and target owner, excluding the acting moderator; delivery requires an active account.

Publication and moderation fanout occur inside their source transactions. Repeated likes do not create repeated notifications.
