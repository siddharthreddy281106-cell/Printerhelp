# Multi-Device Agent Collaboration Contract (Printerhelp)

This repository is developed by **two separate Antigravity instances** on two devices collaborating via GitHub. Every agent session MUST follow these rules to prevent duplicate work or merge conflicts.

## 1. Mandatory Pre-Flight Check Before Any Work

Before editing files or creating a branch, every agent MUST:
1. Run `git fetch origin --prune` and check `git branch -a` and `git log --all --oneline -n 15`.
2. Read `TASK_BOARD.md` to confirm which tasks are already `Done` or `In Progress` on the other device.
3. Pull latest `main` (`git checkout main && git pull origin main`) and create a role-prefixed feature branch.

## 2. Strict Directory & Task Ownership

### Device A — Frontend Agent (Chandan)
- **Owns exclusively:**
  - `apps/web/**` (Customer Web App + Admin UI)
  - `apps/desktop/src/**` & `apps/desktop/index.html` & `apps/desktop/vite.config.ts` (Desktop React/TS UI)
  - `docs/WINDOWS_INSTALLATION.md`
- **Branch prefix:** `feat/frontend-*` or `fix/frontend-*`
- **MUST NOT modify:** `backend/**` or `supabase/**`.

### Device B — Backend Agent (Siddharth)
- **Owns exclusively:**
  - `backend/**` (API endpoints, Supabase Edge Functions, file conversion/validation, retention workers)
  - `supabase/**` (PostgreSQL migrations, RLS policies, private Storage policies, Realtime config)
- **Branch prefix:** `feat/backend-*` or `fix/backend-*`
- **MUST NOT modify:** `apps/web/**` or `apps/desktop/src/**`.

### Shared Contract (`packages/shared/**`, `docs/API_DOCUMENTATION.md`, `docs/DATABASE_SCHEMA.md`)
- Treat `packages/shared/src/api-contract.ts` and `packages/shared/src/domain.ts` as the **agreed contract**.
- Neither agent may silently change field names or route paths. If a contract change is needed, open a dedicated `chore/contract-*` PR and update `docs/API_DOCUMENTATION.md` + `TASK_BOARD.md`.

### Windows Native Spooler (`apps/desktop/src-tauri/**`)
- Coordinated integration task: only edit on a dedicated `feat/windows-spooler-*` branch after confirming on `TASK_BOARD.md` that the other device is not editing it.

## 3. Task Board & Status Discipline

- Update `TASK_BOARD.md` in your PR when starting (`In Progress`) and completing (`Done`) a task, recording your commit hash or PR link.
- Never claim a task is `Done` unless its typecheck, tests, and build pass.
- Never commit `.env` files, Supabase service-role keys, tokens, or secrets.
