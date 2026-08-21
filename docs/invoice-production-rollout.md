# Invoice lifecycle production rollout

This runbook covers the invoice lifecycle from INV-104 and the dual ORD/INV
invoice sequences from NUM-102. The audit command is permanently read-only: it
starts a repeatable-read transaction, marks it read-only, and has no apply or
cleanup mode.

## 1. Generate the pre-deploy report

Run against a recent production snapshot first:

```bash
pnpm --filter @repo/api run invoice:audit:dev -- --output ../../reports/invoice-audit-snapshot.json
```

Production is deployed from registry images, so run the compiled audit through
the one-shot Docker Compose service on the VPS. It uses the same immutable image
and tag as the migration service:

```bash
mkdir -p reports

docker compose \
  --env-file .env \
  -f docker-compose.deploy.yml \
  --profile tools \
  run --rm -T invoice-audit \
  --fail-on-blockers \
  > reports/invoice-audit-production-manual.json
```

Use a new report filename for every manual run and restrict its filesystem
permissions. Never attach a report publicly; order identifiers are internal
business data.

The normal production deployment does not run this audit. To enable it for an
invoice rollout, set the GitHub production environment variable
`RUN_INVOICE_AUDIT=true` before dispatching or merging the release. The deploy
script then runs the service after migrations but before application containers
are recreated. A blocker exits non-zero and stops the release. It runs the audit
again after the backend health check and saves timestamped pre/post reports
under `reports/` on the VPS.

Set `RUN_INVOICE_AUDIT=false` again after the invoice rollout is accepted. It
defaults to `false` when the GitHub variable is absent, so unrelated deployments
do not scan the full invoice history.

## 2. Review the report

Deployment is blocked when `readiness.safeToDeploy` is `false`. Resolve or
explicitly accept every item in `readiness.blockers` before continuing.

Required checks:

- `duplicateInvoiceNumbers` is empty.
- `invalidInvoiceNumbers` is empty or each value has an approved correction.
- `issuedAtWithoutInvoice` is empty.
- `paidWithoutInvoice` is empty or each order has an approved recovery plan.
- `sequences` contains exactly one valid entry for each required prefix, `ORD`
  and `INV`.
- For both entries, `key`, `prefix`, and `expectedPrefix` are equal, while
  `configured` and `counterIsSafe` are both `true`.
- Each `nextInvoiceNumber` is greater than every canonical invoice using the
  same prefix.
- Review `invoiceWithoutIssuedAt` as historical data. Do not infer that those
  invoices were never issued.
- Review all `cleanupCandidates`; they are never automatically eligible for
  cleanup.

Custom/manual invoice numbers reported under the legacy response field
`unparseableForDefaultSequence` do not change either canonical counter and are
kept unchanged.

## 3. Cleanup policy

Do not delete, renumber, compact, or reuse any historical Invoice Number by
default. A failed or cancelled order is only a review candidate.

Cleanup requires all of the following outside this script:

1. Evidence that the invoice was never emailed.
2. Evidence that the invoice was never downloaded or printed.
3. Evidence that the invoice was never supplied to the customer or accounting.
4. Written approval identifying every affected order.
5. A separate, reviewed data-change script with before/after reports and a
   backup reference.

The current system does not persist complete email/download evidence, so the
audit command always sets `automaticCleanupAllowed` to `false`.

## 4. Deploy

1. Record the release commit and save the approved pre-deploy report.
2. Take and verify a restorable database backup.
3. Put invoice-affecting admin operations into a short maintenance window if
   the platform cannot guarantee a consistent deployment.
4. Run `prisma migrate status` against production.
5. Run `prisma migrate deploy` once.
6. Set the GitHub production environment variable `RUN_INVOICE_AUDIT=true` and
   start the release. The deployment script runs the production audit. Confirm
   both the `ORD` and `INV` sequence entries are configured correctly and are
   not behind their maximum observed canonical invoice number.
   The legacy `default` sequence remains intentionally present so the previous
   API version can continue issuing invoices if the audit blocks deployment.
7. Deploy API and email worker from the same release.
8. Deploy Admin and storefront.
9. The deployment script runs a post-health-check audit and saves both reports.
10. End the maintenance window after the smoke tests below pass.
11. Set `RUN_INVOICE_AUDIT=false` after accepting the rollout.

## 5. Post-deploy smoke tests

- Create a pending storefront or non-cash-pickup order without a manual invoice:
  its Order Code uses `ORD` and the invoice shows `Not issued`.
- Create an Admin pickup order paid by cash: its Order Code uses `INV` and the
  invoice shows `Not issued` until issuance.
- Manually issue an invoice for each order type: the number must use the same
  prefix as its Order Code, is saved once, and creates an audit entry.
- Attempt first issuance for failed payment: API rejects it.
- Cancel an unissued order: it remains without an invoice number.
- Confirm a paid order: exactly one invoice with the matching `ORD` or `INV`
  prefix is issued.
- Repeat the payment webhook/action: the same invoice number remains.
- Print from Admin and customer UI only after issuance.
- Refund an issued invoice: PDF/email retain the original invoice number.
- Re-run the audit and save the result as the post-deploy report.

## 6. Monitoring and alerts

Create log alerts for these structured events:

- `invoice.sequence.allocation_failed`: page immediately.
- `invoice.duplicate_allocation`: page immediately.
- `invoice.duplicate_manual_assignment`: alert the operations channel.
- `invoice.document.blocked_unissued`: track and alert on repeated attempts.
- `invoice.issue.skipped_cancelled`: track unexpected volume.

Successful audit events:

- `invoice.issued`
- `invoice.issued_manually`
- `invoice.number_edited`
- `invoice.sequence.synced`

Run the audit on a schedule after rollout. Alert when `safeToDeploy` becomes
false or when `paidWithoutInvoice` becomes non-empty.

## 7. Rollback

- Roll back API, worker, Admin, and storefront to the previous release commit.
- Do not roll back by deleting invoice columns, sequence rows, issued numbers,
  or audit records. The invoice migrations are additive and historical numbers
  must remain immutable.
- Do not delete the legacy `default` sequence during this rollout. It is the
  compatibility bridge for the previous API and should be removed only through
  a separately reviewed cleanup after NUM-102 is stable.
- If allocation behavior is unsafe, disable invoice-affecting operations at the
  application/deployment layer and preserve the database for investigation.
- Restore a database backup only for a confirmed database incident and only
  through the normal incident-approval process.
- Run the audit again after rollback and compare it with both saved reports.
