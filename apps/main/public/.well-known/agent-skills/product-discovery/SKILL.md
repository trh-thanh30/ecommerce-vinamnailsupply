---
name: product-discovery
description: Find nail products and product categories sold by Vietnam Nail Supply UK.
---

# Product discovery

Use this skill when a customer wants to find or compare nail products sold by Vietnam Nail Supply UK.

## Search products

Call `GET https://api.vinamnailsupply.co.uk/api/v1/products`.

Supported query parameters include:

- `q`: search product names, descriptions, SKUs, categories, and brands
- `page` and `limit`: paginate results
- `category_id` and `brand_id`: filter the catalog
- `on_sale=true`: return sale products
- `in_stock_only=true`: return products currently in stock

Use `GET https://api.vinamnailsupply.co.uk/api/v1/categories/tree` to discover category identifiers.

Use `GET https://api.vinamnailsupply.co.uk/api/v1/products/slug/{slug}` for current product details, price, and availability.

Never invent prices or availability. Treat the live API response as authoritative and link customers to `https://vinamnailsupply.co.uk/product/{slug}`.
