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

Do not add a Trivy exception without `statement` and `expired_at`. Scope it with
`paths` or `purls` whenever possible.
