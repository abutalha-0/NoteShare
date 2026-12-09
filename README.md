# Fieldnotes

Fieldnotes has a Django REST Framework API in the root directory and a React/Vite app in [`client/`](./client/). The original static design is retained in `Frontend/` as a reference.

For the architecture and workflows, see [ARCHITECTURE.md](./ARCHITECTURE.md). The [frontend use case diagram](./usecase.puml) has an [A4 PDF](./output/pdf/fieldnotes-usecase-a4.pdf); [usecase-full.puml](./usecase-full.puml) retains the detailed backend API version.

## Run locally

Install Python 3.12, Node.js 22.12 or newer, and pnpm 11. The commands below use a Unix shell; on Windows, use `py -3.12 -m venv .venv`, `.venv\Scripts\python` in place of `.venv/bin/python`, and `copy` in place of `cp`.

From the repository root, prepare the backend:

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
cp .env.example .env
```

If `.env` already exists, keep it instead of copying the template over it. Edit `.env` and replace `DJANGO_SECRET_KEY` with a long random value. Keep `.env` private. This repository includes the demo SQLite database at `db.sqlite3` and its uploaded note PDFs under `media/`; with the default `DB_ENGINE=sqlite` and `SQLITE_NAME=db.sqlite3`, Django opens that data automatically. To start with an empty database instead, remove `db.sqlite3` and run migrations and the seed commands below.

```bash
.venv/bin/python manage.py check
.venv/bin/python manage.py migrate
.venv/bin/python manage.py runserver 127.0.0.1:8000
```

On Windows PowerShell, after installing the prerequisites, use the tracked database as-is:

```powershell
py -3.12 -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
Copy-Item .env.example .env
# Edit .env and set a private DJANGO_SECRET_KEY
.venv\Scripts\python manage.py check
.venv\Scripts\python manage.py migrate
.venv\Scripts\python manage.py runserver 127.0.0.1:8000
```

The `migrate` command applies any migrations missing from the included database while preserving its demo rows.

In a second terminal, from the repository root, prepare and start the frontend:

```bash
cd client
cp .env.example .env
pnpm install --frozen-lockfile
pnpm dev
```

Open `http://localhost:5173`. The frontend sends `/api/v1/` requests through Vite to Django. If Django runs on another address, change `API_PROXY_TARGET` in `client/.env` and restart Vite. Run both servers at the same time.

To use the app, create an account in React with a name, email, and password. Sign-up creates the profile and signs in immediately. The seed command adds a small [Bangladesh university directory](./academics/SEED.md); notes remain empty until users publish them or the optional [local demo content](./demo_data/README.md) is seeded. Academic records can also be created through the [academic API](./academics/API.md) using an administrator account created with `.venv/bin/python manage.py createsuperuser`; the academic API requires its Bearer token. The Django admin site does not manage those records.

## Optional MySQL setup

Set `DB_ENGINE=mysql` in the root `.env` and configure `MYSQL_*` values. MySQL 8 must be running. Before migrating, create the database and a user with permission to create and change tables:

```sql
CREATE DATABASE fieldnotes CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'fieldnotes'@'127.0.0.1' IDENTIFIED BY 'your-local-password';
GRANT ALL PRIVILEGES ON fieldnotes.* TO 'fieldnotes'@'127.0.0.1';
```

Set `MYSQL_PASSWORD=your-local-password` in `.env`, then run `manage.py migrate`. The SQLite and MySQL databases are separate; switching engines does not copy data.

## Verification and code layout

```bash
.venv/bin/python manage.py test --settings=config.test_settings
cd client && pnpm build && pnpm test
```

The backend modules are `accounts/`, `academics/`, `profiles/`, `notes/`, `discussions/`, `moderation/`, and `notifications/`. Shared Django configuration is in `config/`; the API contract and TypeScript wire types are in `contracts/`. The React entry point is `client/src/main.tsx`, routes are in `client/src/app/`, and feature screens are in `client/src/features/`. Each API app has an `API.md` file. The proposed MySQL data model is in [schema/fieldnotes.dbml](./schema/fieldnotes.dbml).

Local uploaded avatars and PDFs are stored in the ignored `media/` directory.
