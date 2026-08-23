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

This task scans the checked-out repository only. Runtime Docker image scanning
is not part of this workflow and is tracked separately as `TRIVY-102`.

The ignore file uses JSON, which Trivy accepts as a strict YAML subset, so the
checkout-only CI job can parse and validate it structurally without installing dependencies. Do not add an
exception without `statement` and `expired_at`. An exception remains valid
through its expiry date in UTC and fails validation on the following day. Scope
it with `paths` or `purls` whenever possible.
