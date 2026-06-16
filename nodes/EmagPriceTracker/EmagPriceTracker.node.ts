import {
    IExecuteFunctions,
    INodeExecutionData,
    INodeType,
    INodeTypeDescription,
} from 'n8n-workflow';
import * as cheerio from 'cheerio';

/**
 * The product fields scraped from an eMAG product page.
 * `price`/`oldPrice` are null when the corresponding element is missing.
 */
export interface EmagProduct {
    title: string;
    price: number | null;
    oldPrice: number | null;
    discount: number | null;
    inStock: boolean;
    stockLabel: string | null;
    image: string | null;
    productId: string | null;
}

/**
 * Parse an eMAG product page's HTML into structured product data.
 * Pure function (no network, no n8n context) so it can be unit-tested
 * against saved HTML fixtures.
 */
export function parseEmagProduct(html: string): EmagProduct {
    const $ = cheerio.load(html);

    // Price
    const priceRaw = $('[data-price]').first().attr('data-price');
    const price = priceRaw ? parseFloat(priceRaw) : null;

    // Old price
    const oldPriceRaw = $('.product-old-price [data-price]').first().attr('data-price');
    const oldPrice = oldPriceRaw ? parseFloat(oldPriceRaw) : null;

    // Discount %
    const discount = oldPrice && price
        ? Math.round(((oldPrice - price) / oldPrice) * 100)
        : null;

    // Stock
    const stockEl = $('span.label-in_stock').first().text().trim();
    const inStock = stockEl.toLowerCase().includes('stoc') || stockEl.length > 0;

    // Product info
    const title = $('h1').first().text().trim();
    const image = $('meta[property="og:image"]').attr('content') ?? null;
    const productId = $('[data-product-id]').first().attr('data-product-id') ?? null;

    return {
        title,
        price,
        oldPrice,
        discount,
        inStock,
        stockLabel: stockEl || null,
        image,
        productId,
    };
}

export class EmagPriceTracker implements INodeType {
    description: INodeTypeDescription = {
        displayName: 'eMAG Price Tracker',
        name: 'emagPriceTracker',
        icon: 'file:emag.svg',
        group: ['transform'],
        version: 1,
        description: 'Track product prices on eMAG.ro',
        defaults: {
            name: 'eMAG Price Tracker',
        },
        inputs: ['main'],
        outputs: ['main'],
        properties: [
            {
                displayName: 'Product URL',
                name: 'productUrl',
                type: 'string',
                default: '',
                placeholder: 'https://www.emag.ro/product-name/pd/XXXXXX/',
                description: 'The URL of the eMAG product page to track',
                required: true,
            },
            {
                displayName: 'Price Drop Alert (%)',
                name: 'priceDropPercent',
                type: 'number',
                default: 0,
                description: 'Emit an alert field if price dropped by this % since last run. Set 0 to disable.',
            },
        ],
    };

    async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
        const items = this.getInputData();
        const returnData: INodeExecutionData[] = [];

        for (let i = 0; i < items.length; i++) {
            const productUrl = this.getNodeParameter('productUrl', i) as string;
            const priceDropPercent = this.getNodeParameter('priceDropPercent', i) as number;

            const html = (await this.helpers.httpRequest({
                method: 'GET',
                url: productUrl,
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                    'Accept-Language': 'ro-RO,ro;q=0.9',
                },
                timeout: 15000,
            })) as string;

            const { title, price, oldPrice, discount, inStock, stockLabel, image, productId } =
                parseEmagProduct(html);

            // Historical price tracking via n8n static data
            const staticData = this.getWorkflowStaticData('node') as {
                [key: string]: { price: number; timestamp: string }[];
            };

            const key = productId ?? productUrl;
            if (!staticData[key]) staticData[key] = [];

            const history = staticData[key];
            const lastPrice = history.length > 0 ? history[history.length - 1].price : null;

            if (price !== null) {
                history.push({ price, timestamp: new Date().toISOString() });
                if (history.length > 30) history.shift();
                staticData[key] = history;
            }

            // Price drop alert
            let priceDropAlert = false;
            let priceDropAmount = null;
            if (priceDropPercent > 0 && lastPrice !== null && price !== null) {
                const dropPct = ((lastPrice - price) / lastPrice) * 100;
                if (dropPct >= priceDropPercent) {
                    priceDropAlert = true;
                    priceDropAmount = Math.round(dropPct * 10) / 10;
                }
            }

            returnData.push({
                json: {
                    title,
                    price,
                    oldPrice,
                    discount,
                    inStock,
                    stockLabel,
                    image,
                    productId,
                    url: productUrl,
                    priceDropAlert,
                    priceDropAmount,
                    lastTrackedPrice: lastPrice,
                    history: history.slice(-5),
                    scrapedAt: new Date().toISOString(),
                },
            });
        }

        return [returnData];
    }
}