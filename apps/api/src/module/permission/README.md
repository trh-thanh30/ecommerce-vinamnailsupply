# Permission catalogue

The permission catalogue, per-user overrides, service and global guard are the
backend authorization source. Controllers declare capabilities with
`@RequirePermissions()`; roles only select the base policy.

## Mapping rules

- A permission describes a business capability, not an HTTP endpoint.
- Several endpoints may require the same permission.
- `STAFF_DEFAULT_PERMISSIONS` mirrors the existing `ADMIN + STAFF` routes.
- Permissions absent from that set are ADMIN-only by default.
- Public and customer-facing routes are outside this admin catalogue.

## Controller migration map

| Module                | Route capability                                                  | Permission                                                 |
| --------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------- |
| assets                | list, read, upload, delete                                        | `asset.list`, `asset.read`, `asset.upload`, `asset.delete` |
| brand/catalog         | create, export, update, delete, search                            | `brand.*`, `catalog.search`                                |
| category              | create, export, update, delete, reorder, import sessions          | `category.*`                                               |
| coupon                | create, read, update, delete                                      | `coupon.*`                                                 |
| customer              | create/read/update/delete, password, loyalty                      | `customer.*`                                               |
| dashboard             | all dashboard widgets                                             | `dashboard.read`                                           |
| inventory             | list/log/detail, stock update                                     | `inventory.read`, `inventory.adjust`                       |
| loyalty               | settings, customer ledger, adjust, award                          | `loyalty.*`                                                |
| notification          | admin list, compose, publish                                      | `notification.*`                                           |
| order                 | list/detail/stats, create, confirm, status/payment/invoice, email | `order.*`                                                  |
| order refund          | list/detail, create, confirm, retry                               | `order.refund.*`                                           |
| payment               | administrative refund                                             | `payment.refund`                                           |
| product               | create, stats/export, update/delete, import                       | `product.*`                                                |
| product variant       | create, update, delete                                            | `product_variant.*`                                        |
| review                | admin read, moderate/delete                                       | `review.*`                                                 |
| review report         | read, resolve/reject                                              | `review_report.*`                                          |
| settings              | storefront/invoice read and update                                | `settings.*`                                               |
| shipping settings     | read and mutate                                                   | `shipping_settings.*`                                      |
| tag                   | create, update, delete                                            | `tag.*`                                                    |
| tax category          | read/audit, create/update                                         | `tax_category.*`                                           |
| users/staff           | CRUD and future permission management                             | `staff.*`                                                  |
| wholesale application | read, approve/reject                                              | `wholesale_application.*`                                  |

When a controller is migrated, its route-level mapping and tests become the
source of truth. Update this catalogue before introducing a new admin
capability.

## Management API

All management endpoints require `staff.manage_permissions` and currently
enforce an active ADMIN actor in the service layer.

- `GET /users/:userId/permissions` returns default, override and effective values.
- `PUT /users/:userId/permission-overrides` batch grants, revokes or resets keys.
- `DELETE /users/:userId/permission-overrides` resets every override.

An override value of `null` removes the row and falls back to the STAFF default.
Every actual change is written to `permission_audit_log` in the same database
transaction as the override mutation.
