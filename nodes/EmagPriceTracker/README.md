# eMAG Price Tracker

Scrapes a single [eMAG.ro](https://www.emag.ro) product page and returns its current
price, discount, stock status and image. It also keeps a rolling price history per
product and can raise an alert when the price drops by a percentage you choose.

## Inputs

| Parameter | Type | Default | Description |
| --- | --- | --- | --- |
| **Product URL** | string | — | The eMAG product page URL, e.g. `https://www.emag.ro/.../pd/XXXXXX/`. Required. |
| **Price Drop Alert (%)** | number | `0` | Set `priceDropAlert` to `true` when the price drops by at least this % since the previous run. `0` disables the alert. |

## Output

One item per input, with the following JSON fields:

| Field | Type | Description |
| --- | --- | --- |
| `title` | string | Product title (`<h1>`). |
| `price` | number \| null | Current price. |
| `oldPrice` | number \| null | Struck-through original price, if discounted. |
| `discount` | number \| null | Discount percent (`oldPrice` → `price`), rounded. |
| `inStock` | boolean | Whether the in-stock label is present. |
| `stockLabel` | string \| null | Raw stock text, e.g. `"În stoc"`. |
| `image` | string \| null | Main product image (`og:image`). |
| `productId` | string \| null | eMAG product id. |
| `url` | string | The product URL that was tracked. |
| `priceDropAlert` | boolean | `true` if the drop met your threshold this run. |
| `priceDropAmount` | number \| null | The drop percentage that triggered the alert. |
| `lastTrackedPrice` | number \| null | Price recorded on the previous run. |
| `history` | array | Last 5 `{ price, timestamp }` points. |
| `scrapedAt` | string | ISO timestamp of this run. |

## How price history works

The node stores price points in n8n's per-node static data (`getWorkflowStaticData`),
keyed by `productId` (falling back to the URL). No external database is needed.
History is capped at the **30 most recent** points per product; the output exposes
the last 5. Because the history lives in the workflow's static data, run this node on
a **schedule** so each execution can compare against the previous price.

## Example

See [`workflows/price-alert-example.json`](../../workflows/price-alert-example.json):
a daily schedule feeds this node, then an **IF** node checks `priceDropAlert` and
routes to your notification node.

## Screenshots

The node configured (Product URL + Price Drop Alert %) with its output JSON:

![eMAG Price Tracker node — config and output](../../docs/screenshots/price-tracker-node.png)

Wired into a workflow:

![eMAG Price Tracker in a workflow](../../docs/screenshots/price-tracker-canvas.png)

## Notes

- Scraping depends on eMAG's current page markup; selectors may need updating if the
  site changes.
- Requests send a desktop User-Agent and `Accept-Language: ro-RO` so eMAG returns the
  Romanian page.
