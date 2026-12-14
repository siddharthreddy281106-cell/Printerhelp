# Deployment Guide

## 1. Central Backend (Supabase + API)

1. Provision a Supabase project and apply PostgreSQL migrations + RLS policies from `backend/`.
2. Create a **private** Storage bucket for uploaded customer documents (public access disabled).
3. Configure Edge Functions / API endpoints matching `docs/API_DOCUMENTATION.md`.
4. Set retention scheduler (default 24 hours post completion/decline).

## 2. Customer & Admin Web App (`apps/web` on Vercel)

1. Connect the repository to Vercel with Root Directory set to `apps/web` (or monorepo build command `npm run build:web`).
2. Configure environment variables (never commit to Git):
   - `NEXT_PUBLIC_APP_URL`
   - `NEXT_PUBLIC_API_BASE_URL`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Deploy and verify security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`).

## 3. Windows Desktop App (`apps/desktop`)

1. Build on Windows 10/11 with Node.js >= 20, Rust (`rustup`), and Visual Studio C++ Build Tools + WebView2 Runtime.
2. Run `npx tauri build` inside `apps/desktop` to generate signed `.msi` and `.exe` (NSIS) installers.
3. Publish signed update artifacts and manifest for `tauri-plugin-updater`.
