# Fieldnotes React client

This is the modular React frontend foundation. The existing `Frontend/` directory remains the static design reference. Feature pages in `src/features/` currently provide route entry points and layout only; API-backed content, forms, authentication, and role-gated navigation are subsequent tasks.

## Run locally

Use Node.js 22 or newer and pnpm.

```bash
cd client
pnpm install --frozen-lockfile
pnpm dev
```

Vite serves the client at `http://localhost:5173`. Requests under `/api/v1/` proxy to Django at `http://127.0.0.1:8000`. For a production bundle, run `pnpm build`.

## Structure

- `src/app/`: route table and shared application shell.
- `src/features/`: independent screens for notes, discussions, saved notes, notifications, profile, and moderation.
- `src/shared/api/http.ts`: typed JSON request helper that enforces relative `/api/v1/` paths and the API error envelope.
- `src/shared/ui/`: reusable presentation components.

The API contract is in `../contracts/`. The shared request helper accepts a bearer token supplied by a future authentication module; it does not store credentials.
