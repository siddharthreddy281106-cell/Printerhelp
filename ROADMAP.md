# Printerhelp development roadmap

This is a living plan, not a release schedule or adoption claim. The default branch includes the first frontend and shared-contract foundation. Milestones below are targets; their completion requires verified code, tests and, where applicable, real hardware.

## 1. Foundation and development preview

- [x] Monorepo structure, shared domain types and API contracts
- [x] Customer and admin web interfaces
- [x] Shop-owner desktop interface and Tauri command skeleton
- [x] Initial validation and route-contract test files
- [x] Architecture, API, database and security specifications
- [ ] Agree on licensing scope and contributor terms
- [ ] Confirm the latest frontend/backend branches are integrated through reviewed pull requests

## 2. Backend and reliable QR-to-order flow

- [ ] Implement Supabase PostgreSQL migrations and tenant-isolated RLS
- [ ] Implement shop registration and authentication, including a stable unique shop QR URL
- [ ] Implement customer shop lookup, private signed uploads, order submission and tracking
- [ ] Implement shop order APIs, Realtime updates, payment-status handling and idempotent approval
- [ ] Validate files server-side, including content signatures, limits and safe document conversion
- [ ] Implement retention and deletion jobs; validate them against the documented policy

Exit criteria: a test shop can register, scan the same QR across sessions, submit a synthetic test document and see its order in the correct desktop account without cross-tenant access.

## 3. Windows integration and private pilot

- [ ] Native printer discovery, connectivity checks and controlled PDF spooling
- [ ] Verify the approval-to-print sequence on Windows 10/11 with representative printers
- [ ] Test duplicate approvals, network outages, retries and recovery
- [ ] Produce signed installers and establish a secure update process
- [ ] Run a limited Bengaluru pilot with participating shops using agreed data-handling safeguards
- [ ] Record real metrics (successful jobs, failure rates, time to approval, feedback) before making adoption claims

## 4. Scale and community readiness

- [ ] Capacity tests for multi-shop traffic and concurrent uploads
- [ ] Observability, queue limits, failure recovery and security review
- [ ] Audit retention, storage costs, backup restoration and rate limits
- [ ] Document stable APIs and versioned releases for reusable components, if approved for open sourcing
- [ ] Publish verified deployment/usage statistics and pilot learnings where appropriate

## How to propose changes

Use the repository's GitHub Issues for non-sensitive bugs and suggestions. See [CONTRIBUTING.md](CONTRIBUTING.md) for workflow and [SECURITY.md](SECURITY.md) for vulnerability handling.
