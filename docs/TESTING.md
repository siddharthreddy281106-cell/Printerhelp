# Testing & Quality Assurance Guide

## Automated Frontend & Shared Contract Tests

Run all workspace checks from the repository root:

```bash
npm run build:shared
npm run typecheck
npm test
npm run build
```

### Current Automated Coverage

- `packages/shared/src/validation.test.ts`: Byte formatting, path-traversal filename sanitization, extension & MIME allowlists, batch file-count/size limits, custom page range parser, printer capability mismatch detection, shop code validation, and order status state machine transitions.
- `apps/web/src/lib/api-contract.test.mjs`: Safe URL encoding for public shop landing and tracking token routes.
- `apps/desktop/src/lib/desktop-contract.test.mjs`: Safe API route generation for shop approval and print job status updates.

## Local verification — January 1, 2027

Verification performed on the Phase 1 default-branch source (commit `7a0439c`) with Node.js 24 and locked npm dependencies:

| Check | Result |
| --- | --- |
| Shared package build | Passed |
| Workspace TypeScript checks | Passed |
| Shared validation tests | 7/7 passed |
| Web route contract test | 1/1 passed |
| Desktop route contract test | 1/1 passed |
| Next.js production build | Passed |
| Vite desktop frontend build | Passed (bundle-size warning) |
| Local web landing and desktop registration screens | Rendered successfully |

These results do not establish backend, data-retention, security or physical printing readiness. The CI workflow repeats the frontend/shared build and test checks; see its run results on GitHub.

## End-to-End & Security Verification Checklist (Once Backend Is Connected)

- **Customer Flow:** QR scan opens `/shop/[shopCode]`, single & multi-file upload, oversized/invalid file rejection, preferences saved, order submitted, `/track/[trackingToken]` updates live, cross-order tracking blocked.
- **Desktop Flow:** Registration/login, QR poster PDF export, real-time order notification (sound + banner), PDF/image preview, double-click idempotency on `APPROVE & PRINT`, Windows Print Spooler output on real hardware, offline reconnection recovery.
