# Architecture — Printerhelp

## System Components

1. **Customer Web Application (`apps/web`)**
   - Framework: Next.js (App Router), React 19, TypeScript, Tailwind CSS.
   - Deployed on Vercel.
   - Routes:
     - `/` — Platform entry & order tracking code lookup.
     - `/shop/[shopCode]` — Unique QR destination per shop: shop details, multi-file upload via signed PUT URLs, per-document printing preferences constrained by printer capabilities, order summary & submission.
     - `/track/[trackingToken]` — Unguessable token-based order status tracking (no customer account required).
     - `/admin` — Protected Platform Administration portal.

2. **Windows Desktop Application (`apps/desktop`)**
   - Frontend: React 19, TypeScript, Tailwind CSS, Vite.
   - Native Shell: Tauri 2 (Rust) targeting Windows 10 and Windows 11.
   - Capabilities: Shop registration/login, 8-section shop console (Dashboard, New Orders, Printing Queue, Completed Orders, QR Code + PDF Poster export, Printers, Settings, Help), safe integrated document preview, idempotent `APPROVE & PRINT`, offline/reconnection state preservation.

3. **Central Cloud Backend (`backend/` — Backend Collaborator)**
   - Supabase (PostgreSQL + Auth + Storage + Realtime) + secure API endpoints.
   - Authoritative source of order state, RLS tenant isolation, file sanitization/conversion, signed URLs, and 24-hour file retention cleanup.

4. **Shared Contract (`packages/shared`)**
   - Single source of truth for TypeScript domain interfaces, status transitions (`ALLOWED_ORDER_TRANSITIONS`), validation rules (`validateOrderFileBatch`, `parsePageRange`, `checkPreferencesAgainstPrinter`), and `API_ROUTES`.

## End-to-End MVP Flow

`Customer Phone -> Scan QR (/shop/[shopCode]) -> Create Upload Session -> Upload to Private Signed URL -> Submit Order -> Cloud Backend Notifies Shop Desktop -> Shop Owner Previews Document -> Collects Cash/UPI -> Clicks APPROVE & PRINT (Idempotent Key) -> Backend Issues Short-Lived Signed Download URL -> Tauri Windows Print Spooler Prints -> Order Status Becomes Completed`
