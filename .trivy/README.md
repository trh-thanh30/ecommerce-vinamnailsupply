# Trivy repository scanning

The CI repository scan blocks fixable `HIGH` and `CRITICAL` dependency
vulnerabilities, secrets, and misconfigurations by default.

Repository variables:

- `ENABLE_GITHUB_CODE_SCANNING=true`: upload SARIF to GitHub Code Scanning.
  Keep this unset when GitHub Code Security is unavailable; the SARIF workflow
  artifact is always retained for 30 days.

The CI repository job scans the checked-out source tree. Before production
deployment, CD also scans every newly built runtime image under its immutable
`sha-*` tag: API, migrator, worker, PDF renderer, storefront, and admin. Each
changed image is scanned in its own matrix job so scans can run in parallel and
report independent results. Images are promoted to `latest` only after every
runtime scan and production deployment pass.

Runtime image fixable `HIGH` and `CRITICAL` vulnerabilities and secrets block
promotion and deploy by default. Runtime SARIF reports are retained per image
for 30 days.

The ignore file uses JSON, which Trivy accepts as a strict YAML subset, so the
checkout-only CI job can parse and validate it structurally without installing
dependencies. Do not add an exception without `statement` and `expired_at`. An
exception remains valid through its expiry date in UTC and fails validation on
the following day. Scope it with `paths` or `purls` whenever possible.
