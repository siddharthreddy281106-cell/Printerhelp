# Architecture — Printerhelp

This document describes the intended end-to-end architecture. The current repository contains the frontend and shared-contract foundation; backend and native printer integrations are pending.

## System components

1. **Customer web application (`apps/web`)**
   - Next.js (App Router), React, TypeScript and Tailwind CSS.
   - Intended web hosting: Vercel or an equivalent compatible host.
   - `/`: platform entry and tracking-code lookup.
   - `/shop/[shopCode]`: shop-specific QR destination, multi-file upload UI, print preferences and order submission.
   - `/track/[trackingToken]`: customer order tracking.
   - `/admin`: platform administration interface; server-side authorization is required.

2. **Windows desktop application (`apps/desktop`)**
   - React, TypeScript, Tailwind CSS and Vite, with a Tauri 2 Rust shell.
   - Interfaces for shop registration/login, dashboard, order queue, completed orders, QR poster export, printer information, settings and help.
   - A native command contract exists, but Windows printer discovery and physical PDF spooling are not implemented.

3. **Central cloud backend (`backend/` — collaborator scope)**
   - Planned Supabase PostgreSQL, Auth, Storage and Realtime with secure API endpoints.
   - Intended authority for order state, tenant isolation, server-side file validation/conversion, signed URLs and 24-hour retention cleanup.
   - No complete backend implementation or production configuration is present on the default branch.

4. **Shared contract (`packages/shared`)**
   - Domain types, status transitions (`ALLOWED_ORDER_TRANSITIONS`), validation helpers (`validateOrderFileBatch`, `parsePageRange`, `checkPreferencesAgainstPrinter`) and `API_ROUTES`.

## Target end-to-end workflow

```text
Customer phone -> shop-specific QR route -> cloud API creates upload session
-> private signed upload -> submit order -> shop receives order
-> shop reviews document and collects cash/UPI directly -> explicit approval
-> short-lived print download -> Windows print spooler -> order status update
```

The shared contract defines the integration boundary. UI behavior is not an assurance that storage, permissions, retention, Realtime notifications or native printing already work. See [ROADMAP.md](../ROADMAP.md) for integration milestones.
