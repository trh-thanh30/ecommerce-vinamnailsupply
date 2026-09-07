# Pro forma thermal 80mm preview

## Goal

Allow the admin draft-order Pro forma flow to preview a compact 80mm thermal PDF while preserving the existing A4 preview.

## Design

- The existing `Preview Pro forma` action continues to call the endpoint without a format and produces the current A4 document.
- A new `Preview 80mm` action sends `format=THERMAL_80` to `/order/admin/pro-forma.pdf`.
- The API validates the format using the shared invoice-format resolver, passes it through `ProFormaInvoiceService`, and sends it to the HTML PDF renderer.
- Thermal Pro forma uses the receipt template's compact 80mm layout, regardless of the selected A4 invoice template. The document remains clearly marked `PRO FORMA INVOICE`.
- The existing simple-PDF fallback remains unchanged; it is used only when HTML rendering fails.

## Testing

- Service tests verify A4 defaults and thermal format propagation to template and renderer.
- Template tests verify thermal CSS and preserved Pro forma wording.
- Existing A4, renderer, and admin type checks remain green.
