# Printerhelp — QR Print Management System

**Scan. Upload. Approve. Print.**

Printerhelp is a commercial QR-based print management platform built for small and medium-sized printing shops. Customers scan a shop's permanent QR code, upload documents from their phone without installing an app or sharing their phone number, configure printing preferences, and track progress. Shop owners receive orders in a lightweight Windows desktop console, inspect documents safely, collect payment independently, and click **APPROVE & PRINT** to spool directly to Windows printers.

## Division of Ownership (Frontend / Backend)

- **Frontend & Shared Contract (this workspace setup):**
  - `packages/shared` (`@printerhelp/shared`): Domain models, status state machines, validation helpers, upload limits, printer capability checks, and typed API/Realtime contracts.
  - `apps/web` (`@printerhelp/web`): Mobile-first Customer Web Application (Next.js + React + TypeScript + Tailwind CSS) + Platform Admin Portal UI.
  - `apps/desktop` (`@printerhelp/desktop`): Shop Owner Desktop Application UI (React + TypeScript + Tailwind CSS + Vite) + Tauri 2 Windows shell (`apps/desktop/src-tauri`).
- **Backend (Collaborator Scope — `backend/`):**
  - Supabase PostgreSQL schema & migrations, Row Level Security (RLS), Supabase Auth, Private Storage signed URLs, Realtime channels, server-side file validation / DOC-to-PDF conversion, and 24-hour file retention jobs implementing `packages/shared/src/api-contract.ts`.

## Quick Start (Frontend)

```bash
npm install
cp .env.example apps/web/.env.local
cp .env.example apps/desktop/.env
npm run typecheck
npm test
npm run build
```

Run development servers:

```bash
npm run dev:web      # Customer & Admin web app at http://localhost:3000
npm run dev:desktop  # Desktop console web UI at http://localhost:1420
```

## Documentation

- [Architecture Overview](docs/ARCHITECTURE.md)
- [API Documentation](docs/API_DOCUMENTATION.md)
- [Database Schema Contract](docs/DATABASE_SCHEMA.md)
- [Security & Threat Model](docs/SECURITY.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Windows Installation Guide](docs/WINDOWS_INSTALLATION.md)
- [Testing Guide](docs/TESTING.md)
