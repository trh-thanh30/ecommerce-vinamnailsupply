# Payment Email Logo Link Design

## Goal

Make the logo in the payment-link and payment-received emails clickable so it redirects to the storefront homepage.

## Scope

- Add `href="{{storefrontUrl}}"` to the logo image in `order-payment-link.mjml.hbs`.
- Add `href="{{storefrontUrl}}"` to the logo image in `order-payment-received.mjml.hbs`.
- Do not change email colors, layout, copy, or URL generation.

## Success Criteria

Both payment email templates render the logo as a link using the existing `storefrontUrl` template variable.
