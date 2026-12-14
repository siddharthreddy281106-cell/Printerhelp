# Security & Threat Model — Printerhelp

## Threat Model Summary

| Risk Area | Frontend Controls | Backend / Desktop Controls |
| :--- | :--- | :--- |
| Malicious file uploads | Allowlist extensions, MIME & size checks, sanitized display filenames | Magic-byte signature verification, sandboxed DOC/DOCX→PDF conversion, private bucket only |
| Cross-shop data access | Shop-scoped routes; never pass raw tenant IDs as trust anchors | PostgreSQL RLS on all tenant tables + server-side `shop_id` enforcement |
| Order enumeration | Unguessable `trackingToken` routes (`/track/[trackingToken]`) | Cryptographically random tracking tokens + per-IP rate limiting |
| Duplicate physical prints | Client-side lock (`inFlightApprovalsRef`) + single `idempotencyKey` per approval click | Unique `idempotency_key` constraint on `print_jobs` + atomic status transition |
| Secret exposure | Only `NEXT_PUBLIC_*` / `VITE_*` public vars in frontends; `.env*` gitignored | No service-role keys or DB passwords in Next.js client or Tauri desktop binary |
| Unauthorized printing | No auto-print; explicit `APPROVE & PRINT` button disabled until `securityStatus === 'clean'` | Print jobs can only be created from validated, owner-approved orders |
| Unsafe shell execution | Native Win32 Print Spooler bindings in Rust (`apps/desktop/src-tauri`) | Never interpolate customer filenames or order fields into shell commands |

## Security Posture Note

Security is achieved through layered controls, least privilege, and continuous testing—never claim any system is 100% immune. Document and remediate findings before production release.
