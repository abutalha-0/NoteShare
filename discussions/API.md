# Discussions API

All paths have the `/api/v1/discussions/` prefix. Public GET endpoints list visible topics and replies; writes require a verified, active bearer token. Lists use `limit` (1–100, default 30) and `offset` (default 0).

| Method | Path | Purpose |
| --- | --- | --- |
| GET, POST | `/` | Search/list topics or create one |
| GET | `/me/` | List own nondeleted topics |
| GET, PATCH, DELETE | `/{topic_id}/` | Read, edit, or soft-delete a topic |
| POST | `/{topic_id}/close/` | Close an open topic |
| GET, POST | `/{topic_id}/replies/` | Read or add threaded replies |
| PATCH, DELETE | `/{topic_id}/replies/{reply_id}/` | Edit or soft-delete an owned reply |

Topic creation accepts `title` and optional `description`. Topic listing supports `q`, `author`, and `status` filters. Reply creation accepts `body` and optional `parent_reply_id` in the same topic. Deleted and moderator-hidden replies remain as bodyless placeholders to preserve thread ancestry.
