# Fieldnotes API contract

This document defines the shared contract for the modular DRF backend and React client. The existing endpoint descriptions in `accounts/API.md`, `academics/API.md`, `profiles/API.md`, and `notes/API.md` remain the detailed feature references. `contracts/api.ts` defines the response and request types for the implemented modules. Changes to an existing endpoint must update its feature document, these shared types, and its tests in the same task.

## Version and transport

- All application endpoints are under `/api/v1/` and retain their trailing slash. IDs are UUID strings. Dates and times are UTC ISO 8601 strings.
- JSON requests send `Content-Type: application/json`; file uploads use `multipart/form-data` with the browser-generated boundary. PDF and avatar downloads return binary responses, not JSON.
- JSON success responses are objects, not a universal `data` wrapper. Lists return `{ "count": number, "limit": number, "offset": number, "results": [...] }`. `count` is the total before pagination. There is no cursor or `next` URL in v1.
- Errors return `{ "error": string }`. The client displays the message and branches on HTTP status; it must not parse the message for control flow. The target DRF layer must preserve this shape for authentication, validation, unsupported media type, and method errors.
- JSON and private file responses send `Cache-Control: no-store`. The client sends credentials through the Bearer header, not cookies.
- The React client uses relative `/api/v1/` URLs. Local development will proxy that path to Django; production will route the same path to Django. This avoids putting a server hostname in components.

## Status and authentication

| Status | Meaning for the client |
| --- | --- |
| `200` | Read, update, or idempotent action succeeded. |
| `201` | Resource created. |
| `400` | Invalid JSON, fields, query, or business-rule input. Show the error near the form where possible. |
| `401` | Missing, expired, or invalid access token. Clear or refresh the session as appropriate. |
| `403` | Valid identity lacks the required role or account state. |
| `404` | Record is absent, hidden, or not owned; do not reveal which case applies. |
| `405` | HTTP method is unsupported. |
| `409` | Request conflicts with current resource state or a uniqueness rule. |
| `413` | Request or upload exceeds its endpoint limit. |
| `415` | JSON endpoint received an unsupported media type. This is a target DRF rule; only accounts enforces it today. |

Authentication uses `Authorization: Bearer <access_token>`. An access token lasts 15 minutes. Login and refresh return `{ access_token, refresh_token, token_type: "Bearer", expires_in }`, where `expires_in` is seconds. Refresh tokens rotate on every refresh and last 30 days. Logout revokes the supplied refresh token. The client must replace both tokens together after refresh and retry a failed request at most once. Public reads may omit the header; an invalid supplied header is a `401`. Account registration requires email verification before login. Authenticated mutations require an active, verified account. Academic writes require the `admin` role.

The frontend will keep tokens in one authentication module rather than feature components. Storage and cross-tab session behavior will be chosen when that module is implemented; this contract does not imply that browser `localStorage` is safe for tokens.

## Existing endpoint groups

| Module | Base path | Reads | Mutations |
| --- | --- | --- | --- |
| Accounts | `/api/v1/auth/` | `GET me/` | Registration, verification, login, refresh, logout, password reset. |
| Academics | `/api/v1/academics/` | Five public collections and details. | Admin `POST` collection and `PATCH` detail. |
| Profiles | `/api/v1/profiles/` | Own/public profile and access-checked avatar. | Owner profile `PATCH`, avatar `POST`/`DELETE`. |
| Notes | `/api/v1/notes/` | Explore, detail, PDF, comments, own notes, saved notes. | Drafts, metadata, PDF, resources, publish/archive, likes, saves, comments. |

Collection pagination defaults to 50 for academics and 30 for notes, with a maximum limit of 100. Both use a zero-based `offset`. Academic search uses `q` and may filter departments/courses by related UUIDs. Note explore uses `q`, academic IDs, publisher ID, `kind`, and `order=recent|liked`. The React client must send backend IDs, not the prototype's display labels or sample IDs.

Profile public responses omit private values by returning `null` or `[]` for hidden fields. Own profile responses include email and privacy controls. Explore shows only published notes with an available PDF and visible publisher; owner endpoints expose the owner's drafts and archived notes. A saved hidden note remains in the saved list as `{ available: false, note: null }`. Deleted or moderated comments retain their ID and parent link while `body` and `author` become `null`.

## Files and request limits

- Avatar upload: multipart field `avatar`, still JPEG/PNG/WebP, at most 2 MB and 3000 × 3000 pixels; served as WebP through an access-checked endpoint.
- Note PDF upload: multipart field `pdf`, readable unencrypted PDF, 1–500 pages, at most 20 MB; served through an access-checked endpoint. `?download=true` requests attachment disposition.
- Private draft PDFs and private avatars require a Bearer header. The React reader must fetch them as blobs before displaying them; a plain `<iframe src>` or `<img src>` cannot attach that header.
- Current JSON body limits are 16 KiB for accounts, academics, and profiles, and 64 KiB for notes. The DRF migration should retain these limits unless an endpoint contract and tests are intentionally changed.
- Note resources are zero to five ordered HTTP(S) links without embedded credentials. Profile interests are zero to ten ordered unique labels.

## Implementation boundaries

The backend modules own validation, permissions, visibility, and persistence. The React modules own presentation, local form state, and API calls. The client never decides whether hidden content is public or whether a user is an admin; the server enforces those rules.

Standalone discussions, notifications, reporting, and moderation have schema designs but no implemented endpoints. Their paths, response types, event rules, and permissions must be specified before each module is built. The static frontend's sample reads, votes, notification counts, and moderation queue are not API contracts.

## Known differences to resolve during DRF migration

1. Accounts already uses DRF `APIView`; academics, profiles, and notes use Django function views with their own JSON parsing and error wrappers.
2. Accounts returns `415` for a wrong JSON content type. The other JSON endpoints currently parse the body without consistently checking that header.
3. Method errors from Django's `require_http_methods` are not guaranteed to use the shared `{ "error": string }` shape.
4. Request size and pagination bounds vary by module as stated above. Preserve the documented limits during refactoring; change them only with explicit contract and test updates.

These differences are migration work, not a claim that current code already conforms to every target rule.
