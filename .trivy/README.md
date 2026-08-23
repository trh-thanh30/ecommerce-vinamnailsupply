# Trivy repository scanning

The CI repository scan always blocks `HIGH` and `CRITICAL` secrets and
misconfigurations. Fixable dependency vulnerabilities are initially reported
without blocking because the repository has an existing baseline to remediate.

Repository variables:

- `TRIVY_ENFORCE_VULNERABILITIES=true`: fail CI on fixable `HIGH` or `CRITICAL`
  dependency vulnerabilities.
- `ENABLE_GITHUB_CODE_SCANNING=true`: upload SARIF to GitHub Code Scanning.
  Keep this unset when GitHub Code Security is unavailable; the SARIF workflow
  artifact is always retained for 30 days.

The CI repository job scans the checked-out source tree. Before production
deployment, CD also scans every newly built runtime image under its immutable
`sha-*` tag: API, migrator, worker, PDF renderer, storefront, and admin. Images
are promoted to `latest` only after the runtime scan and production deployment
both pass.

Runtime image `HIGH` and `CRITICAL` secrets always block promotion and deploy.
Fixable runtime vulnerabilities follow `TRIVY_ENFORCE_VULNERABILITIES`, matching
the repository rollout policy. Runtime SARIF reports are retained for 30 days.

The ignore file uses JSON, which Trivy accepts as a strict YAML subset, so the
checkout-only CI job can parse and validate it structurally without installing
dependencies. Do not add an exception without `statement` and `expired_at`. An
exception remains valid through its expiry date in UTC and fails validation on
the following day. Scope it with `paths` or `purls` whenever possible.
