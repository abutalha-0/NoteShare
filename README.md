# Fieldnotes

The new modular React foundation is in [client/README.md](./client/README.md). The original static design reference remains in `Frontend/`.

Django REST Framework API backend using MySQL through Oracle's Connector/Python backend. The modules cover authentication, the academic directory, profiles, notes, independent discussions, reporting and moderation, and notifications.

## Local setup

Requires Python 3.12 and a local MySQL 8 server.

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
cp .env.example .env
```

Replace the example secret and database password in `.env`. Create a local MySQL database and user with permission to create and change tables:

```sql
CREATE DATABASE fieldnotes CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'fieldnotes'@'127.0.0.1' IDENTIFIED BY 'replace-with-local-database-password';
GRANT ALL PRIVILEGES ON fieldnotes.* TO 'fieldnotes'@'127.0.0.1';
```

Then verify the project:

```bash
.venv/bin/python manage.py check
.venv/bin/python manage.py migrate
.venv/bin/python manage.py runserver
```

The APIs are documented in each app's `API.md` and in [contracts/API_CONTRACT.md](./contracts/API_CONTRACT.md). Configure `JWT_SIGNING_KEY` to a long random value in production; if omitted, Django's secret key is used. Configure the `EMAIL_*` settings for outgoing verification and reset messages. In local debug mode, email defaults to the console. Profile avatars and note PDFs use `MEDIA_ROOT` for local development; configure durable private storage for production.

All seven API apps use DRF `APIView` classes and a shared JSON/error transport in `config/api.py`. Bearer authentication is implemented in `accounts/authentication.py`; the academic admin role is checked by `academics/permissions.py`. Each app keeps response mapping and business rules within its own module. JSON endpoints use DRF's JSON parser, and file uploads use the multipart parser. The shared contract and TypeScript wire types are in `contracts/`.

Run the API test suites without a MySQL server:

```bash
.venv/bin/python manage.py test --settings=config.test_settings
```

The proposed data model is in [schema/fieldnotes.dbml](./schema/fieldnotes.dbml). It was transferred from the UI planning workspace and adapted for MySQL; [schema/README.md](./schema/README.md) records the differences. Local secrets and the virtual environment are ignored by Git.
