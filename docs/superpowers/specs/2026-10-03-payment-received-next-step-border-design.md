# Payment Received “What Happens Next” Border Removal

## Goal

Remove the visible border from the “What happens next?” information block and prevent the footer from appearing as a separate light-mode strip in the payment-received email.

## Scope

- Update `apps/api/src/module/email/templates/order-payment-received.mjml.hbs`.
- Remove only the inline `border:1px solid #C7DDF5` declaration from `.payment-review-note`.
- Change the footer section background from `#FAF8F9` to `#FFFFFF` and set `border-top="1px solid #F8C6E1"`, matching the header separator.
- Preserve existing copy, typography, spacing, dark-mode overrides, and template variables.

## Verification

- Confirm the template no longer defines an inline border on `.payment-review-note`.
- Confirm the footer uses a white background and a `1px solid #F8C6E1` top border.
- Confirm no unrelated template markup or styles change.
