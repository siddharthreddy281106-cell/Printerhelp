# Printerhelp Task Board (Frontend / Backend Split)

> Both Antigravity devices MUST read this file and run `git fetch origin` before starting work.

## Completed on `main`

| Task | Owner | Status | Notes / Commit |
| :--- | :--- | :--- | :--- |
| Phase 1: Workspace, Design System & Shared Contract (`packages/shared`) | Frontend (Chandan) | Done | Merged via PR #1 (`7a0439c`) |
| Phase 2 UI: Customer QR Landing, Multi-file Upload, Print Preferences & Tracking (`apps/web`) | Frontend (Chandan) | Done (awaiting live backend API) | Merged via PR #1 (`7a0439c`) |
| Phase 3 UI: Desktop Console (Auth, 8-section Sidebar, Preview, QR Poster PDF, Printers, Settings) | Frontend (Chandan) | Done (awaiting backend & Windows build) | Merged via PR #1 (`7a0439c`) |
| Phase 6 UI: Admin Portal UI (`/admin` shop search, suspend/activate) | Frontend (Chandan) | Done (awaiting backend admin API) | Merged via PR #1 (`7a0439c`) |
| Phase 1–7 Docs (`README.md`, `docs/*.md`, `backend/README.md`) | Frontend (Chandan) | Done | Merged via PR #1 (`7a0439c`) |

## Active / Remaining Tasks (Do Not Duplicate!)

### Backend Agent Queue (Siddharth — `backend/**`, `supabase/**`)
| Task | Owner | Status | Branch / Notes |
| :--- | :--- | :--- | :--- |
| B1: Supabase project & PostgreSQL schema migrations (11 tables) | Backend (Siddharth) | Todo | Match `docs/DATABASE_SCHEMA.md` |
| B2: PostgreSQL RLS policies & role auth (`platform_admin`, `shop_owner`, `shop_staff`) | Backend (Siddharth) | Todo | Strict tenant isolation |
| B3: Private Storage bucket + signed upload/download URLs + magic-byte validation | Backend (Siddharth) | Todo | Match `API_ROUTES` in `packages/shared` |
| B4: Customer public endpoints (`/public/shops/:shopCode`, upload session, submit, track) | Backend (Siddharth) | Todo | Rate-limited tracking endpoint |
| B5: Shop desktop endpoints & Supabase Realtime order events | Backend (Siddharth) | Todo | Idempotent `approve-print` |
| B6: DOC/DOCX -> safe PDF server-side conversion & 24h file retention cleanup | Backend (Siddharth) | Todo | Sandbox conversion, no macros |
| B7: Admin endpoints (`/admin/dashboard`, shop status, subscription plans) | Backend (Siddharth) | Todo | Audited admin access |

### Frontend / Integration Queue (Chandan — `apps/web/**`, `apps/desktop/**`)
| Task | Owner | Status | Branch / Notes |
| :--- | :--- | :--- | :--- |
| F1: Dedicated PDF page-by-page canvas viewer (`pdfjs-dist`) in `OrderDetailPanel` | Frontend (Chandan) | Todo | Page nav + zoom + page count |
| F2: Inline Admin subscription plan editor & audit log viewer tabs in `/admin` | Frontend (Chandan) | Todo | Connects to B7 |
| F3: Supabase Realtime WebSocket subscription hook in Desktop (`apps/desktop`) | Frontend (Chandan) | Todo (waiting on B5) | Reconnection + missed-order catchup |
| F4: Frontend E2E integration tests against live backend | Frontend (Chandan) | Todo (waiting on B4/B5) | Customer -> Desktop flow |

### Windows Native Build Queue (Coordinated on Windows 10/11)
| Task | Owner | Status | Branch / Notes |
| :--- | :--- | :--- | :--- |
| W1: Win32 Print Spooler (`EnumPrintersW`, PDF printing, job cancel) in `src-tauri` | Coordinated | Todo | Requires Windows 10/11 + Rust + real printer |
| W2: Signed NSIS/MSI installer & updater manifest | Coordinated | Todo | Requires Windows build runner |
