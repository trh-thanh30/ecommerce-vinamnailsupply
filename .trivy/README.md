# Trivy repository scanning

The CI repository scan reports dependency vulnerabilities at every severity.
Fixable `HIGH` dependency vulnerabilities remain visible but do not block CI;
only fixable `CRITICAL` dependency vulnerabilities block CI. `HIGH` and
`CRITICAL` secrets and misconfigurations still block CI.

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

Runtime image scans report fixable `HIGH` and `CRITICAL` vulnerabilities, but
only fixable `CRITICAL` vulnerabilities block promotion and deploy. `HIGH` and
`CRITICAL` secrets still block. Runtime SARIF reports are retained per image for
30 days.

The ignore file uses JSON, which Trivy accepts as a strict YAML subset, so the
checkout-only CI job can parse and validate it structurally without installing
dependencies. Do not add an exception without `statement` and `expired_at`. An
exception remains valid through its expiry date in UTC and fails validation on
the following day. Scope it with `paths` or `purls` whenever possible.
