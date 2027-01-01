# Contributing to Printerhelp

Thanks for taking an interest in Printerhelp. The project is in its early development phase.

## Licensing and participation

The repository can be viewed publicly, but the owners have not yet agreed to an open-source license. Bug reports, ideas and documentation feedback are welcome. Until the maintainers agree on licensing and contribution terms, please do not assume that the repository is licensed for external redistribution, use or code contributions. Coordinate with the maintainers before submitting external code.

## Reporting bugs or suggesting enhancements

- Check existing issues first and describe the expected result, observed behavior and relevant version or commit.
- For UI bugs, include browser/OS details and a screenshot using synthetic data.
- For integration bugs, include steps to reproduce, API error codes and sanitized logs (not credentials or real customer files).
- Do not disclose security vulnerabilities or private data in a public issue; follow [SECURITY.md](SECURITY.md).

## Development workflow for authorized collaborators

1. Fetch the latest main branch and check open pull requests and active work with the team.
2. Create a scoped branch from current main and keep the work focused.
3. Respect ownership boundaries: coordinate frontend/desktop, backend, shared API contracts, and native Windows printing changes with the corresponding owners.
4. Install dependencies using `npm ci` and build shared types before running the workspace checks.
5. Use synthetic documents and test accounts. Never commit real environment variables, secrets, customer documents, generated build artifacts or logs containing private data.
6. Open a pull request with a concise summary, test results, known limitations and screenshots where relevant. Contract changes must be coordinated and documented in [the API documentation](docs/API_DOCUMENTATION.md).
7. Obtain appropriate maintainer review before integrating changes.

```bash
npm ci
npm run build:shared
npm run typecheck
npm test
npm run build
```

Native Windows printing and backend security require additional integration testing beyond these scripts. Do not mark an integration complete merely because its interface compiles.

## Design principles

- Prefer explicit shop-owner approval before any physical print job.
- Enforce authorization and tenant isolation on the server, not only in the UI.
- Keep file access private and temporary; do not include secrets in client applications.
- Preserve shared contracts or document and coordinate intentional changes.
- Fail safely when an API, printer or storage service is unavailable.

See [ROADMAP.md](ROADMAP.md) for priorities and [docs/TESTING.md](docs/TESTING.md) for verification.
