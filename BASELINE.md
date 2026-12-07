# Project baseline

Recorded on 2026-12-07 before the modular DRF and React work, from commit `a5444bf` on `main`.

## Environment

- Python 3.12.3
- Dependencies installed from `requirements.txt` into the ignored `.venv/` directory
- Backend checks use `config.test_settings`, which runs against an in-memory SQLite database

## Verification

| Command | Result |
| --- | --- |
| `.venv/bin/python manage.py test accounts academics profiles notes --settings=config.test_settings` | Passed: 33 tests |
| `.venv/bin/python manage.py check --settings=config.test_settings` | Passed: no issues |
| `.venv/bin/python manage.py makemigrations --check --dry-run --settings=config.test_settings` | Passed: no changes detected |

These results do not verify the configured MySQL database or migrations on MySQL; no local MySQL connection was used. The current `Frontend/` is a static browser-local prototype with no build or test command.

## Current module inventory

- `accounts`: UUID users, roles, email verification, password reset, JWT access tokens, and rotating refresh sessions. Its HTTP views use DRF.
- `academics`: universities, disciplines, departments, subjects, and courses.
- `profiles`: owner and public profiles, interests, privacy controls, and avatar storage.
- `notes`: drafts, PDFs, publication, explore, resources, likes, saves, and note comments.
- `Frontend/`: static HTML, CSS, and JavaScript with sample data and `localStorage`; it does not call the backend API.
- `schema/`: the broader DBML design, including discussions, notifications, and moderation features that have not yet been implemented as backend apps.
