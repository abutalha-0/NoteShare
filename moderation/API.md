# Moderation API

All paths have the `/api/v1/moderation/` prefix and require an active, verified bearer token.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/reports/` | Member | Report a target |
| GET | `/cases/` | Moderator/admin | Paginated queue, optional `status` |
| GET | `/cases/{case_id}/` | Moderator/admin | Reports and action history |
| POST | `/cases/{case_id}/actions/` | Moderator/admin | Record and apply a decision |

Reports accept `target_type` (`note`, `note_comment`, `discussion_topic`, `discussion_reply`, `profile_user`), `target_id`, `reason`, and optional `details`. A target has one active case. A reporter can contribute once to that case. A resolved case is retained in history; a later report opens a new case.

Case responses include `target_label`, a short title or excerpt for the moderator queue.

Actions accept `kind` and `explanation`. Kinds: `begin_review`, `dismiss`, `hide_content`, `restore_content`, `suspend_account`, `reopen`. Hide and restore change content visibility. Suspension changes the target owner's account status and records that user on the action. Each decision and its effect commit together.
