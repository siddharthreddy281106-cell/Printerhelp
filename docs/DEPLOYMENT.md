# Deployment guide (development and planned production)

No complete production backend or published Windows installer is included on the default branch. This guide is a deployment plan; do not expose a public customer upload flow until the backend and security gates have been verified.

## 1. Central backend (Supabase + API)

1. Implement PostgreSQL migrations and tenant-isolated RLS in the backend workspace using the [schema contract](DATABASE_SCHEMA.md).
2. Implement authentication and endpoints defined by the [API contract](API_DOCUMENTATION.md).
3. Configure private document storage, scoped short-lived signed URLs, server-side validation, safe conversion and cleanup.
4. Verify authorization, retention and rate limits using synthetic test data.

## 2. Customer and admin web application

1. Install the locked workspace dependencies and verify the build from the repository root with `npm ci` and `npm run build:web`.
2. Configure a Next.js-compatible hosting project with access to the full npm workspaces monorepo.
3. Set the client environment values according to `.env.example`:
   - `NEXT_PUBLIC_APP_URL`
   - `NEXT_PUBLIC_API_BASE_URL`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Verify that public variables contain no server secrets.
5. Test the permanent QR route, signed upload flow, tracking, rate limits and admin authorization against a controlled backend before opening access to users.

## 3. Windows desktop app

1. Use Windows 10/11, Node.js 20+, Rust, Visual Studio C++ Build Tools and WebView2 Runtime.
2. Complete the native printer commands, then verify printer detection, connectivity, PDF spooling and cancellation with test documents and hardware.
3. Build with the Tauri toolchain and verify installation, signing and updates before publishing an installer.

See the [Windows installation specification](WINDOWS_INSTALLATION.md). It describes the intended user-facing experience, not a currently available signed download.
