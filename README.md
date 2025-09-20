# NumMemo

Turn numbers into memories. NumMemo lets each user store personal explanations for numbers 1–999 and search them quickly.

Note: This app was completely created with GPT‑5 Codex. No code was changed by a human developer.

## Dev

- Install: `pnpm install`
- Hot dev (web + API): `pnpm dev:hot`
- Web (Vite): http://localhost:5173
- API (Express): http://localhost:3001

## Scripts

- `pnpm build:server` — build API
- `pnpm start:server` — start compiled API
- `pnpm dev:server` — API with hot reload (nodemon + ts-node)
- `pnpm dev:web` — start web with HMR
- `pnpm dev:hot` — start API + web together (hot reload)
- `pnpm lint` — lint all workspaces
- `pnpm test` — run tests (if present)

## Notes

- Storage: JSON files under `data/` (per‑user mappings and users).
- Security: set `JWT_SECRET` in production; cookies are httpOnly, SameSite=Lax.
