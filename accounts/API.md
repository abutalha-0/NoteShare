# Accounts API

Base path: `/api/v1/auth/`. JSON requests send `Content-Type: application/json`. Errors return `{"error": "..."}` and responses use `Cache-Control: no-store`.

| Endpoint | Request fields | Success |
| --- | --- | --- |
| `POST register/` | `display_name`, `email`, `password` | `201` with an active account; a profile is created with the given name |
| `POST login/` | `email`, `password` | `200` with access and refresh tokens |
| `POST refresh/` | `refresh_token` | `200` with a new access and refresh token pair |
| `POST logout/` | `refresh_token` | `200`; revokes the refresh session |
| `GET me/` | `Authorization: Bearer <access_token>` | `200` with ID, email, status, and roles |

Sign-up requires a name, email, and password. Names are at most 80 characters. Email addresses are trimmed and lowercased. Passwords must pass Django's configured validators, including a minimum of 12 characters. A successful registration creates an active student account and its profile in one transaction. The React app signs in immediately afterward. No verification or reset email is sent in the MVP.

Access tokens are signed HS256 JWTs valid for 15 minutes. Refresh tokens are opaque random values valid for 30 days; only SHA-256 hashes are stored. Each refresh rotates its token, so the prior value cannot be reused. Logout revokes the supplied refresh token. The React client keeps tokens in memory, so reloading the page requires signing in again.

`accounts/serializers.py` validates request fields and formats responses, `accounts/authentication.py` validates Bearer access tokens, and `accounts/services.py` handles account and session rules. JSON bodies are limited to 16,384 bytes. A non-JSON request content type returns `415`.
