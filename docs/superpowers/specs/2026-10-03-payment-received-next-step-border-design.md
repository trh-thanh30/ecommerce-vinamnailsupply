# Payment Received “What Happens Next” Border Removal

## Goal

Remove the visible border from the “What happens next?” information block in the payment-received email.

## Scope

- Update `apps/api/src/module/email/templates/order-payment-received.mjml.hbs`.
- Remove only the inline `border:1px solid #C7DDF5` declaration from `.payment-review-note`.
- Preserve the existing background color, border radius, padding, copy, and layout.

## Verification

- Confirm the template no longer defines a border on `.payment-review-note`.
- Confirm no unrelated template markup or styles change.
