# Fieldnotes React client

The modular React client uses the existing `Frontend/` design as its visual reference. Its notes, discussions, saved list, notifications, profile, moderation queue, and share/report dialogs call the DRF API. An account dialog handles sign-in and registration in the same style.

## Run locally

Start Django first using the setup in the repository README, then run the client with Node.js 22.12 or newer and pnpm 11:

```bash
cd client
cp .env.example .env
pnpm install --frozen-lockfile
pnpm dev
```

Vite serves `http://localhost:5173` and proxies `/api/v1/` to Django at the `API_PROXY_TARGET` value in `client/.env` (`http://127.0.0.1:8000` by default). Registration creates an active account and profile, then signs the user in.

The app shows real empty states until academic records, users, notes, and discussions exist in the database. Run the backend seed command to populate a small academic directory. The optional local demo content command adds sixteen example notes with PDFs and discussion activity. The Share note form selects university and department first; choosing a listed course fills its subject automatically. Users can also leave course blank and choose a subject. Publishing a note creates a draft, uploads a PDF, then publishes it. An upload or publish error leaves the draft in the account; retry from the open form. Tokens remain in memory, so a page reload signs the user out.

## Structure

- `src/app/`: routes, shell, and shared dialogs.
- `src/features/`: API clients and screens for each domain.
- `src/shared/api/`: relative API transport and pagination helpers.
- `src/design/`: CSS copied from the static reference, with small React adaptations.

The API contract is in `../contracts/`. Run `pnpm build` and `pnpm test` to check the client.
