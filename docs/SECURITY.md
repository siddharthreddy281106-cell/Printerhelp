# Security and threat model — Printerhelp

This is a design and implementation checklist, not a certification. The default branch currently includes client-side controls and interface contracts only; all server and Windows requirements must be implemented and tested before handling real documents.

| Risk | Client / interface design | Required backend / native verification |
| --- | --- | --- |
| Malicious file uploads | Extension, MIME and size checks; sanitized display filenames | Verify content signatures; private bucket; safely isolate document conversion and reject unsafe input |
| Cross-shop data access | Shop-scoped routes | Enforce server authorization and PostgreSQL RLS on tenant data; test cross-tenant denial |
| Order enumeration | Token-based tracking routes | Generate unpredictable tokens and enforce rate limits without exposing private records |
| Duplicate physical jobs | Approval UI and idempotency-key contract | Atomically enforce unique print-job idempotency keys; handle retry and job-state transitions safely |
| Secret exposure | Public client configuration only; environment files excluded from Git | Never ship service-role keys or database credentials in client code or desktop binaries |
| Unauthorized printing | Explicit approval interface and validation-status checks | Authorize the shop owner; prevent print-job creation before validation and approval |
| Unsafe native execution | Typed Tauri printing command skeleton | Implement and verify safe Win32 printer integration; never interpolate customer inputs into shell commands |
| Sensitive document retention | Limited preview and download design | Enforce short-lived signed URLs and the documented deletion schedule, including cleanup and failure recovery |

## Before a production pilot

- Test authorization with independent synthetic shop accounts and deliberate cross-tenant requests.
- Verify file validation, retention and deletion using synthetic documents.
- Review rate limits, error handling, logs and secret management.
- Test approval retries and native printing on Windows using real printer hardware but non-sensitive test data.
- Resolve security findings before handling real customer files.

Use [the security reporting policy](../SECURITY.md) for private vulnerability disclosures.
