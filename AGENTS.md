# Repository Guidelines

This document guides contributors working on the Numbers App.

## Project Structure & Module Organization
- `src/` — application source (core logic, helpers, CLI/UI).
- `tests/` — automated tests mirroring `src/` structure (e.g., `tests/math/` for `src/math/`).
- `assets/` — static data or fixtures used by examples/tests.
- `scripts/` — local dev utilities (build, release, maintenance).
- Keep modules small and single‑purpose; colocate closely related files.

## Build, Test, and Development Commands
- `pnpm install` — install dependencies.
- `pnpm build` — produce a production build into `dist/`.
- `pnpm dev` — run locally with hot reload.
- `pnpm test` — run unit tests once.
- `pnpm test:watch` — run tests in watch mode.
- `pnpm lint` — run linters and format checks.
- `node dist/index.js` — run the built CLI/app entry.

## Coding Style & Naming Conventions
- Indentation: 2 spaces; UTF‑8 files; LF line endings.
- TypeScript/JavaScript preferred; use ES modules.
- Naming: `camelCase` for vars/functions, `PascalCase` for classes/types, `kebab-case` for files and folders.
- Keep functions < 50 LOC when reasonable; prefer pure functions for math.
- Use Prettier + ESLint. Run `pnpm lint` and fix with `pnpm lint --fix`.

## Testing Guidelines
- Framework: Vitest or Jest (whichever is configured).
- Test files: `*.test.ts` next to code or in `tests/` mirroring paths (e.g., `src/math/add.ts` → `tests/math/add.test.ts`).
- Aim for ≥90% critical path coverage (math/validation). Check with `pnpm test -- --coverage`.
- Use table‑driven tests for numeric edge cases (NaN, ±Infinity, big ints, negatives).

## Commit & Pull Request Guidelines
- Commit style: concise imperative subject (≤72 chars), optional body:
  - Example: `feat(math): add safeDivide handling for zero`
- Scope commits logically; avoid mixed refactors + features.
- PRs must include: clear description, linked issue (if any), steps to test, and screenshots/CLI output when UI/CLI behavior changes.
- CI must pass: build, lint, tests.

## Security & Configuration Tips
- Do not commit secrets; use `.env.local` and sample in `.env.example`.
- Validate all user/CLI inputs; reject non‑finite numbers.
- Prefer constant‑time comparisons where applicable to secrets.

## Agent‑Specific Instructions
- Obey this file’s scope at repo root.
- Before large changes, open a draft PR to discuss approach.
