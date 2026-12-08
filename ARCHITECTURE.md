# Fieldnotes architecture and use cases

This document describes the code in this repository as of 8 December 2026. Fieldnotes is a university study library: members publish PDF notes, find and discuss material, manage a profile, and receive notifications. Moderators review reports; administrators maintain the academic directory through the API. The editable frontend-only diagram is in [`usecase.puml`](usecase.puml), with an [A4 PDF](output/pdf/fieldnotes-usecase-a4.pdf). The operation-level backend API diagram remains in [`usecase-full.puml`](usecase-full.puml).

## 1. System boundary and actors

| Actor | Meaning | Main capabilities |
| --- | --- | --- |
| Visitor | No access token | Register, sign in, and call public read endpoints for the academic directory, published notes, visible discussions, and public profiles. The current React app requires sign-in before showing these screens. |
| Member | Active, verified account with a Bearer token | All public reads, plus profile editing, note publishing, engagement, discussions, reporting, saved notes, and notifications. Registration assigns the `student` role. |
| Moderator | Active account with the `moderator` role | Member actions plus moderation queue, case inspection, and decisions. |
| Administrator | Active account with the `admin` role | Moderator actions plus academic directory creation and updates. A Django superuser receives this role. |

These are use case roles, not four separate account tables. A user can have multiple entries in `user_roles`. In code, the moderation permission accepts either `moderator` or `admin`; the academic write permission accepts `admin`. Every authenticated API request also requires an active, verified account.

## 2. System at a glance

```mermaid
flowchart LR
    Browser[React/Vite browser client] -->|JSON, multipart, Bearer JWT| API[Django REST API /api/v1]
    API --> Accounts[Accounts and roles]
    API --> Academics[Academic directory]
    API --> Profiles[Profiles]
    API --> Notes[Notes and PDFs]
    API --> Discussions[Discussions]
    API --> Moderation[Moderation]
    API --> Notifications[Notifications]
    Accounts & Academics & Profiles & Notes & Discussions & Moderation & Notifications --> ORM[Django ORM]
    ORM --> DB[(SQLite or MySQL)]
    Profiles & Notes --> Storage[(Private media storage)]
```

The repository has three practical layers:

1. **Presentation:** `client/src/` is the current React/TypeScript application. `Frontend/` is the original static design reference, not a second running application.
2. **HTTP and domain logic:** `config/urls.py` mounts seven versioned Django REST Framework modules. Each module has URL definitions and views; domain rules live mainly in `services.py` and query/validation helpers. The backend can be used independently of React.
3. **Persistence:** Django models and migrations store structured data in SQLite by default or MySQL when configured. Django's storage API stores PDF and avatar bytes separately; database rows hold their storage keys and metadata.

The Vite development server proxies `/api/v1/` to Django. The browser uses relative API paths, so the frontend does not hardcode the Django host. `contracts/api.ts` defines TypeScript wire types and `contracts/API_CONTRACT.md` records the API contract.

## 3. Request and authentication path

`client/src/main.tsx` wraps the app in `BrowserRouter`, `AuthProvider`, and `ModalProvider`. `App.tsx` shows `AuthPage` while signed out; after sign-in, it renders the application shell and feature routes. `AppShell.tsx` owns navigation, theme, and notification/review badges. Feature folders contain screens and small API clients. All those clients use `authSession.request` or `requestBlob`, which call `shared/api/http.ts` for fetch, JSON/blob responses, Bearer headers, and `{error: "..."}` handling.

On the server, `config/urls.py` routes `/api/v1/<domain>/` to a module's `urls.py`. Its view checks permissions, parses input, calls a domain service or query, and serializes the result. `config/api.py` provides common JSON parsing, JWT authentication defaults, consistent error responses, and `Cache-Control: no-store`. Services enforce ownership, state transitions, validation, and transactions; the ORM reads or changes models. For example, `POST /api/v1/notes/me/<id>/publish/` goes from the notes view to `notes.services.publish_note`, checks the draft and stored PDF, changes status in a transaction, and invokes notification fanout.

Registration creates an active, verified user, student role, and profile in one transaction. The account model separates password hashes into `PasswordCredential`, roles into `UserRole`, and refresh sessions into `AuthSession`. Login issues a 15-minute HS256 JWT access token and a 30-day opaque refresh token; only the refresh token's SHA-256 hash is stored in the database. Refresh rotates that token. Backend authentication rejects suspended or otherwise inactive accounts. The React client keeps access tokens in memory and the refresh token in `sessionStorage`; on a tab reload it tries refresh and `/auth/me/` to restore the session. Its request wrapper retries once after a 401 caused by an expired access token. Logout clears browser state and revokes the refresh session.

## 4. Domain modules and ownership

| Module | Owns | Main dependencies and rules |
| --- | --- | --- |
| `accounts/` | `User`, credentials, roles, sessions, auth endpoints | Establishes identity and active/verified status used by all other modules. |
| `academics/` | Universities, disciplines, departments, subjects, courses | A department belongs to a university and discipline; a course belongs to a department and subject. Public lookup hides inactive records and descendants. Admin writes validate parent activity. |
| `profiles/` | One profile per user, ordered interests, avatar | Stores display name, bio, affiliation, and per-field privacy switches. Public serialization omits private data. Avatar upload/download goes through access-checked endpoints. |
| `notes/` | Notes, PDF asset metadata, links, likes, saves, threaded comments | A note belongs to a publisher, department, and subject, with optional course. Drafts require a PDF before publication. Public queries filter unpublished, hidden, deleted, or unavailable notes. |
| `discussions/` | Independent topics and nested replies | Topics are separate from note comments. Authors own edits and deletion. Deleted/hidden replies become placeholders so the reply tree remains understandable. |
| `moderation/` | Reports, cases, and action history | Reports can target a note, note comment, discussion topic/reply, or profile. One active case per target; decisions and their content/account effects commit together. |
| `notifications/` | Recipient-owned inbox events | Publication, likes, comments, replies, and moderation actions create notifications. Destination links are checked again when read, because content may have become inaccessible. |

### Core data relationships

```mermaid
erDiagram
    USER ||--|| PROFILE : has
    USER ||--o{ USER_ROLE : holds
    USER ||--o{ AUTH_SESSION : opens
    UNIVERSITY ||--o{ ACADEMIC_DEPARTMENT : contains
    DISCIPLINE ||--o{ ACADEMIC_DEPARTMENT : classifies
    ACADEMIC_DEPARTMENT ||--o{ COURSE : offers
    SUBJECT ||--o{ COURSE : categorizes
    USER ||--o{ NOTE : publishes
    ACADEMIC_DEPARTMENT ||--o{ NOTE : categorizes
    SUBJECT ||--o{ NOTE : categorizes
    NOTE ||--o| NOTE_PDF_ASSET : has
    NOTE ||--o{ NOTE_RESOURCE : links
    NOTE ||--o{ NOTE_COMMENT : receives
    USER ||--o{ SAVED_NOTE : saves
    NOTE ||--o{ SAVED_NOTE : saved_as
    USER ||--o{ DISCUSSION_TOPIC : starts
    DISCUSSION_TOPIC ||--o{ DISCUSSION_REPLY : contains
    MODERATION_CASE ||--o{ REPORT : groups
    MODERATION_CASE ||--o{ MODERATION_ACTION : records
    USER ||--o{ NOTIFICATION : receives
```

This is a **conceptual** relationship view. The full schema, including all columns and constraints, is in `schema/fieldnotes.dbml`. Moderation cases and notifications each have several optional foreign keys but enforce exactly one target per row. Note comments and discussion replies each have an optional parent of the same type, which creates a thread. Likes and saves link a user to a note with a composite primary key. Most user content uses timestamps for soft deletion or moderation hiding, preserving discussion ancestry and audit history.

## 5. Main workflows

### Find and read a note

1. The client loads active academic options and requests `/api/v1/notes/` with search text and optional university, department, subject, course, publisher, or kind filters. It can sort by recent or liked.
2. `notes.queries.visible_notes` limits results to published, nondeleted, nonhidden notes with a PDF and an active verified publisher. The view paginates and serializes cards.
3. Opening a note requests metadata and, separately, its PDF through an access-checked endpoint. Comments are another paginated request. A member can like, save, or comment; a visitor can only read through the API.

### Share a note

1. The member selects a department and subject, optionally a course, and provides metadata. A course must match the chosen department and subject.
2. The client creates a **draft** through `/notes/me/`, then uploads a PDF to the draft. The server validates its signature, readability, encryption state, page count (1–500), and size (at most 20 MB). It stores the bytes through Django storage and metadata in `NotePdfAsset`.
3. The client calls the publish endpoint. The service checks that the draft is unrestricted, the academic references are valid, and the stored PDF exists. It changes the state to `published` and creates department-scoped new-note notifications in one database transaction.
4. The author can later edit published metadata, archive the note, or soft-delete it through backend endpoints. Only an unrestricted draft can replace or remove its PDF. The current React sharing form focuses on draft/upload/publish; some owner operations exist only in the API.

### Discuss material

Note comments belong to a specific public note; discussion topics are standalone. Members can create either, add nested replies, and edit or soft-delete their own contributions. A topic author can close a topic, preventing new replies. Deleted or hidden comments/replies remain as placeholders so child replies retain context. New comments/replies notify the relevant note/topic owner and, for nested replies, the parent author.

### Report and moderate

A member submits a reason and optional details for one of five supported target types. The service finds or creates the target's active case and prevents duplicate reports from the same reporter in that case. A moderator or administrator can list cases, inspect reports/action history, and record a decision with an explanation. Available actions are begin review, dismiss, hide content, restore content, suspend account, and reopen. Hiding changes the target's moderation timestamp; suspension changes the owner's account status. A resolved case remains in history, and a later report can start a new case. Relevant users receive moderation notifications.

### Receive notifications

The inbox is scoped to the authenticated recipient and shows unread count and paginated events. Events are produced by domain services during note publication, new likes, note comments, discussion replies, and moderation updates. The recipient can mark an item read. Before supplying a destination URL, the notification service checks whether the linked note or discussion is still visible to that user; an unavailable target has no destination. Moderation case links are only supplied to moderators/admins.

## 6. Use case diagram guide

Open `usecase.puml` in a PlantUML renderer for the 18-use-case frontend diagram. The A4 PDF lays out those same use cases for printing. Its actors are Visitor, Member, and Moderator / Admin; the latter two roles share the frontend review screen. The visitor can register or sign in, while the app shows feature screens after sign-in. The diagram includes only actions exposed by the React UI: note sharing and reading, engagement, discussions, profiles, notifications, note reporting, and review decisions. It omits API-only functions such as academic record maintenance, note archiving, and editing discussion posts. For the complete backend scope, `usecase-full.puml` retains 49 individual API use cases. The SVG files are Graphviz previews of the PlantUML actors, use cases, groups, and associations. Internal mechanisms such as JWT rotation, PDF validation, database writes, and automatic notification fanout are described above rather than drawn as human-initiated use cases.

## 7. Important scope and deployment notes

- `pending_review` exists in the note status enum but has no publication review workflow in this MVP. Email verification and password reset token tables exist, but the corresponding routes and outbound email are not implemented.
- The Django admin route exists, but academic record maintenance is implemented in the admin-only REST API, not as Django admin model registration.
- Uploaded media is local by default. The README calls out durable private storage and production deployment as future work. The database may be SQLite or MySQL; repository tests run against SQLite.
- `demo_data/` and academic seed commands populate local examples. They are setup data, not part of an end-user use case.
- The `Frontend/` directory is a static visual reference. For current behavior, inspect `client/src/` and the Django modules.
