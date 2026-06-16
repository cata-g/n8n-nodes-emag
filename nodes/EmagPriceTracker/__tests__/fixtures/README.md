# Test fixtures

HTML snapshots used by `parseEmagProduct.test.ts`.

## Real (live snapshots from emag.ro)

Captured with the node's exact request headers. They cover in-stock products
and a range of price formats, which is the common real-world case.

| File | Price | Notes |
| --- | --- | --- |
| `real-instock-samsung-a16.html` | `639.84` | decimal price, in stock |
| `real-instock-iphone17pro.html` | `6599.99` | decimal price, in stock |
| `real-instock-galaxy-s25.html` | `3099` | integer price (no decimals), in stock |

None of the live top-listing products carried a struck-through old price at
capture time, so the discount and out-of-stock paths use synthetic fixtures.

## Synthetic (hand-authored)

Minimal pages that mirror the verified eMAG selector structure, used to
exercise paths not present in the live snapshots:

| File | Exercises |
| --- | --- |
| `synthetic-discount.html` | old price via `.product-old-price [data-price]` → discount % |
| `synthetic-out-of-stock.html` | no `span.label-in_stock` → `inStock=false` |
