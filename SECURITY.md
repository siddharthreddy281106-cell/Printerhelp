# Security policy

## Development preview

Printerhelp is not yet production-ready. No released or supported production version is published in this repository as of the current development phase. Backend authorization, private document storage, retention enforcement, and native Windows printing still require implementation and integration verification. Do not submit real personal documents, identification, financial records or confidential files to a development instance.

## Reporting a potential vulnerability

Please report security-sensitive findings privately. If GitHub's private vulnerability reporting is available for this repository, use the **Security** tab and its private reporting option. Otherwise arrange a private contact with the repository maintainers before sharing sensitive details.

Include:
- affected commit, component and relevant environment;
- a concise description of the impact;
- minimal reproduction steps using synthetic data and accounts you control;
- suggested mitigation, if available.

Do not post credentials, real customer data, live access tokens or exploitable details in a public issue or pull request. Do not test unauthorized accounts or infrastructure, access real customer documents, or disrupt a shop's operations.

The maintainers can coordinate triage and disclosure privately. A response time or bounty is not guaranteed.

## Security requirements

- Server-enforced tenant isolation and role authorization
- Private document storage with short-lived signed URLs
- Server-side file signature validation, size limits and safe conversion
- Explicit user approval and idempotency before physical printing
- Temporary file retention and verified cleanup
- No production secrets in client applications or the repository

See the [security and threat model](docs/SECURITY.md) for the design requirements; these are not claims of a completed security audit.
