# n8n-nodes-emag

![npm version](https://img.shields.io/npm/v/n8n-nodes-emag.svg)
![n8n community node](https://img.shields.io/badge/n8n-community%20node-EA4B71.svg)
![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)
![Tests](https://img.shields.io/badge/tests-15%20passing-brightgreen.svg)
![eMAG.ro](https://img.shields.io/badge/eMAG.ro-scraper-orange.svg)

Community [n8n](https://n8n.io) nodes for automating [eMAG.ro](https://www.emag.ro),
Romania's largest online marketplace.

The first node tracks product prices and fires an alert when a price drops.

![eMAG Price Tracker node — config and output](docs/screenshots/price-tracker-node.png)

> **Disclaimer** — This is an unofficial package not affiliated with eMAG. It works
> by scraping public product pages, so it can break if eMAG changes their HTML.
> Intended for personal use (e.g. watching a price before you buy). Respect eMAG's
> terms of service and don't hammer their servers.

## Nodes

| Node | What it does |
| --- | --- |
| [eMAG Price Tracker](nodes/EmagPriceTracker/README.md) | Scrapes a product page for price, discount, stock and image; keeps a price history and can flag a price drop. |

More eMAG-related nodes will be added to this package over time.

## Installation

### From the n8n UI (recommended)

1. Go to **Settings → Community Nodes → Install**.
2. Enter `n8n-nodes-emag` and confirm.
3. The **eMAG Price Tracker** node appears in the node panel.

### With npm

```bash
npm install n8n-nodes-emag
```

(For self-hosted n8n, install into your n8n user folder / custom extensions directory.)

## Example workflow

[`workflows/price-alert-example.json`](workflows/price-alert-example.json) — a daily
schedule → eMAG Price Tracker → IF (price dropped) → alert placeholder. Import it via
**Workflows → Import from File** and swap the final node for your email/Telegram/Slack
node.

## Local development

```powershell
cd D:\upwork\portofolio\n8n\n8n-nodes-emag
npm install
npm run build
```

Run inside n8n via Docker (mounts the built package as a custom extension):

```powershell
docker run -it --rm --name n8n -p 5678:5678 `
  -v n8n_data:/home/node/.n8n `
  -v "D:\upwork\portofolio\n8n\n8n-nodes-emag:/home/node/.n8n/custom/n8n-nodes-emag" `
  -e N8N_CUSTOM_EXTENSIONS="/home/node/.n8n/custom/n8n-nodes-emag" `
  docker.n8n.io/n8nio/n8n
```

Open <http://localhost:5678>.

## Tests

```bash
npm test
```

Unit tests cover the HTML parser (against real eMAG page snapshots plus synthetic
discount/out-of-stock fixtures) and the node's stateful logic (price history,
30-entry cap, and the price-drop alert thresholds).

## License

[MIT](LICENSE) © Catalin Barabas
