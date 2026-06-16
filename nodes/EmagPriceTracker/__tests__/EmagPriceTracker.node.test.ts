import type { IExecuteFunctions, INodeExecutionData } from 'n8n-workflow';
import { EmagPriceTracker } from '../EmagPriceTracker.node';

type StaticData = { [key: string]: { price: number; timestamp: string }[] };

/** Minimal eMAG-shaped page with a single price and a stable product id. */
function pageHtml(price: number, productId = 'P1'): string {
    return `<html><body>
        <form data-product-id="${productId}"><h1>Test Product</h1></form>
        <div class="product-new-price" data-price="${price}"></div>
        <span class="label label-in_stock">În stoc</span>
    </body></html>`;
}

/** Build a fake IExecuteFunctions that shares one staticData object across runs. */
function makeContext(
    staticData: StaticData,
    params: { productUrl: string; priceDropPercent: number },
    httpRequest: jest.Mock,
): IExecuteFunctions {
    return {
        getInputData: () => [{ json: {} }],
        getNodeParameter: (name: string) => (params as Record<string, unknown>)[name],
        getWorkflowStaticData: () => staticData,
        helpers: { httpRequest },
    } as unknown as IExecuteFunctions;
}

async function run(
    staticData: StaticData,
    price: number,
    priceDropPercent = 0,
): Promise<INodeExecutionData['json']> {
    const httpRequest = jest.fn().mockResolvedValue(pageHtml(price));
    const ctx = makeContext(
        staticData,
        { productUrl: 'https://www.emag.ro/x/pd/P1/', priceDropPercent },
        httpRequest,
    );
    const result = await new EmagPriceTracker().execute.call(ctx);
    return result[0][0].json;
}

describe('EmagPriceTracker.execute — price history', () => {
    it('accumulates price history across runs in static data', async () => {
        const staticData: StaticData = {};
        await run(staticData, 100);
        await run(staticData, 90);
        await run(staticData, 95);

        expect(staticData['P1'].map((h) => h.price)).toEqual([100, 90, 95]);
    });

    it('caps stored history at 30 entries', async () => {
        const staticData: StaticData = {
            P1: Array.from({ length: 30 }, (_, i) => ({ price: i, timestamp: 't' })),
        };
        const out = await run(staticData, 999);

        expect(staticData['P1']).toHaveLength(30);
        // oldest (price 0) dropped, newest (999) kept
        expect(staticData['P1'][0].price).toBe(1);
        expect(staticData['P1'][29].price).toBe(999);
        // output only exposes the last 5 points
        expect((out.history as unknown[]).length).toBe(5);
    });
});

describe('EmagPriceTracker.execute — price drop alert', () => {
    it('fires the alert when the drop meets the threshold', async () => {
        const staticData: StaticData = {};
        await run(staticData, 100); // seed last price
        const out = await run(staticData, 80, 10); // 20% drop, threshold 10%

        expect(out.priceDropAlert).toBe(true);
        expect(out.priceDropAmount).toBe(20);
        expect(out.lastTrackedPrice).toBe(100);
    });

    it('does not fire when the drop is below the threshold', async () => {
        const staticData: StaticData = {};
        await run(staticData, 100);
        const out = await run(staticData, 95, 10); // 5% drop, threshold 10%

        expect(out.priceDropAlert).toBe(false);
        expect(out.priceDropAmount).toBeNull();
    });

    it('does not fire on the first run (no previous price)', async () => {
        const out = await run({}, 100, 10);
        expect(out.priceDropAlert).toBe(false);
        expect(out.lastTrackedPrice).toBeNull();
    });

    it('stays disabled when threshold is 0', async () => {
        const staticData: StaticData = {};
        await run(staticData, 100);
        const out = await run(staticData, 1, 0); // huge drop but alerts disabled

        expect(out.priceDropAlert).toBe(false);
    });
});

describe('EmagPriceTracker.execute — output shape', () => {
    it('returns the expected scraped fields', async () => {
        const out = await run({}, 250);
        expect(out).toMatchObject({
            title: 'Test Product',
            price: 250,
            inStock: true,
            productId: 'P1',
            url: 'https://www.emag.ro/x/pd/P1/',
        });
        expect(out.scrapedAt).toEqual(expect.any(String));
    });
});
