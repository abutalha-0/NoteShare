# Implemented backend module status

Updated 2026-12-07 for Task 5. This records the implemented API scope, not deployment readiness.

| Module | Implemented and verified through the SQLite test suite |
| --- | --- |
| Accounts | Registration, verification, login, refresh rotation, logout, password reset, active-account checks, roles, and JSON error handling. Refresh also requires a verified email timestamp. |
| Academics | Public active-only directory, filters and pagination, administrator create/update, parent-activity rules, and visibility of inactive records to administrators. |
| Profiles | Owner/public reads, privacy controls, affiliations, interests, avatar validation and access-checked download, replacement and removal. |
| Notes | Drafts, metadata, resources, PDF validation and download, publish/archive, explore, likes, saves, comments, and visibility rules. A moderated draft cannot change or remove its PDF. |
| Discussions | Topic search and lifecycle, nested replies, soft deletion, moderated placeholders, ownership and visibility rules. |
| Moderation | Reports across five target types, one active case per target enforced by a unique key, moderator queue and decisions, transactional hide/restore/suspension. |
| Notifications | Recipient-owned inbox, unread count, read state, event fanout, destination access checks, and department-scoped new-note delivery. |

Verification command:

```bash
.venv/bin/python manage.py test --settings=config.test_settings
.venv/bin/python manage.py check --settings=config.test_settings
.venv/bin/python manage.py makemigrations --check --dry-run --settings=config.test_settings
```

The test settings use an in-memory SQLite database. MySQL migration and API behavior have not been verified here because no local MySQL environment is configured. Production file storage and deployment settings remain separate work.
