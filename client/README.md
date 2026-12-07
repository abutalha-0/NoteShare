# Fieldnotes React client

This is the modular React frontend. The existing `Frontend/` directory remains the static design reference. Step 7 ports its layout, styles, sample notes and PDFs, reader, discussions, saved notes, notifications, profile, moderation, and share/report dialogs. An account dialog provides sign-in, registration, verification, and password reset in the same visual style. The user approved adding these authentication screens because they did not exist in the static prototype.

The static content remains demo data. Saved notes, likes, and locally shared notes use a separate React demo storage key; they are not server records. The account dialog calls the DRF authentication endpoints, while feature data and actions are connected to the API in Step 8. Authentication tokens remain in memory, so a page reload signs the user out.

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
- `src/features/`: independent screens for notes, discussions, saved notes, notifications, profile, moderation, and authentication.
- `src/shared/api/http.ts`: typed JSON request helper that enforces relative `/api/v1/` paths and the API error envelope.
- `src/shared/ui/`: reusable presentation components.

The API contract is in `../contracts/`. The auth module owns credentials and refresh handling. Run `pnpm test` for its session tests.
