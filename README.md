# Printerhelp

**Scan. Upload. Approve. Print.**

Printerhelp is an early-stage QR-based print-management platform for independent print shops and their customers. It is being developed to replace cumbersome document sharing and manual print queues with a mobile upload flow and a shop-owner desktop console. The initial focus is small and medium-sized shops in India.

> **Project status:** Phase 1 foundation / development preview. The web and desktop interfaces, shared contracts and validation utilities are in this repository. The cloud backend, production document processing and actual Windows print-spooler integration are not complete on the default branch. Do not use the current preview for real customer documents or production printing.

## Why this project exists

Print shops often receive files over messaging apps or email, with print preferences conveyed manually. This can create queues, expose personal phone numbers, leave sensitive files on shared machines and lead to printing mistakes. Printerhelp's intended workflow is to let a customer scan a shop-specific QR code, select their documents and print preferences, follow their order, and collect it after the shop owner has explicitly approved printing.

The aim is to provide a practical, reusable foundation for small-business print workflows. Pilot testing in Bengaluru is a target, not a claim of current deployment or adoption.

## Current capabilities and planned integrations

| Component | Status on the default branch |
| --- | --- |
| Customer web application | UI and typed API client for shop landing, upload, print configuration, and order tracking |
| Shop desktop application | React/Vite interface for login, orders, QR poster, printers and settings |
| Platform administration | Admin interface and API client; requires backend authorization and endpoints |
| Shared contracts | TypeScript domain models, validation, API routes, and order state transitions |
| Cloud backend | Specification only; implementation and live integration pending |
| Windows printing | Tauri shell and command interfaces; native printing is not implemented |
| Public demo / installers | Not published through this repository |

## Interface previews

Screenshots of the actual locally built frontend, captured without a backend or real customer data. These illustrate the UI only; they are not a live service demonstration.

![Customer landing and tracking screen](docs/screenshots/customer-home.png)

![Shop registration screen](docs/screenshots/shop-registration.png)

## Intended workflow

```mermaid
flowchart LR
  Customer["Customer scans shop QR"] --> Web["Mobile web: upload + preferences"]
  Web --> Backend["Cloud API + private storage (planned)"]
  Backend --> Shop["Shop desktop: review + approve"]
  Shop --> Printer["Windows print spooler (planned)"]
  Backend --> Track["Order status"]
```

Payments are intended to be collected directly by the shop. The platform does not currently process payments.

## Repository layout

- `apps/web`: Next.js, React, TypeScript, Tailwind CSS; mobile customer flow and admin portal.
- `apps/desktop`: React, Vite, TypeScript, Tailwind CSS; shop console and Tauri 2 Windows shell.
- `packages/shared`: shared domain models, API/Realtime contracts, validation and state transitions.
- `backend`: collaborator workspace for planned Supabase PostgreSQL, authentication, storage, Realtime and secure API implementation.
- `docs`: architecture, API, database, security, deployment, testing and Windows setup specifications.

## Getting started

Requirements: Node.js 20 or later, npm 10 or later, and Git. The native desktop shell additionally requires a supported Rust/Tauri Windows development environment.

```bash
git clone https://github.com/siddharthreddy281106-cell/Printerhelp.git
cd Printerhelp
npm ci
npm run build:shared
cp .env.example apps/web/.env.local
cp .env.example apps/desktop/.env
npm run dev:web      # http://localhost:3000
# In a second terminal:
npm run dev:desktop  # http://localhost:1420
```

In Windows PowerShell, use `Copy-Item .env.example apps/web/.env.local` and `Copy-Item .env.example apps/desktop/.env` instead of `cp` if needed.

The environment template contains placeholders. Replace the API URLs and Supabase public values only when a compatible backend is available. The landing screen and unauthenticated desktop UI can be inspected locally; live uploads, registration, tracking and printing require backend/native implementation. Do not put a service-role key, database password, real customer file or private token in the repository or client environment.

## Quality checks

```bash
npm run build:shared
npm run typecheck
npm test
npm run build
```

Local verification of the initial foundation (Node.js 24, January 1, 2027): shared build passed, TypeScript checks passed, all 9 unit/contract tests passed, and both web and desktop frontend production builds passed. The desktop build produced a bundle-size warning, which is a performance optimization opportunity. The GitHub Actions workflow repeats these checks on pull requests and the main branch.

These scripts cover the frontend/shared workspaces. A successful JavaScript build does not validate the native Windows print pipeline or backend security.

## Documentation

- [Development roadmap](ROADMAP.md)
- [Architecture overview](docs/ARCHITECTURE.md)
- [API documentation](docs/API_DOCUMENTATION.md)
- [Database schema contract](docs/DATABASE_SCHEMA.md)
- [Security policy](SECURITY.md)
- [Security and threat model](docs/SECURITY.md)
- [Deployment guide](docs/DEPLOYMENT.md)
- [Windows installation specification](docs/WINDOWS_INSTALLATION.md)
- [Testing guide](docs/TESTING.md)
- [Contribution guidelines](CONTRIBUTING.md)

## Licensing

The repository is publicly visible, but an open-source license has not yet been agreed by the project owners and contributors. Public visibility alone does not grant an open-source license. Licensing and the scope of any community-maintained components are pending; see [CONTRIBUTING.md](CONTRIBUTING.md) for how to share feedback in the meantime.
