import { readFileSync } from 'fs';
import { join } from 'path';
import { parseEmagProduct } from '../EmagPriceTracker.node';

const fixture = (name: string): string =>
    readFileSync(join(__dirname, 'fixtures', name), 'utf8');

describe('parseEmagProduct — real eMAG snapshots', () => {
    it('parses an in-stock product with a decimal price (Samsung A16)', () => {
        const p = parseEmagProduct(fixture('real-instock-samsung-a16.html'));
        expect(p.title).toBe('Telefon mobil Samsung Galaxy A16, Dual SIM, 128GB, 4GB RAM, 4G, Gray');
        expect(p.price).toBe(639.84);
        expect(p.oldPrice).toBeNull();
        expect(p.discount).toBeNull();
        expect(p.inStock).toBe(true);
        expect(p.stockLabel).toContain('stoc');
        expect(p.productId).toBe('199713393');
        expect(p.image).toMatch(/^https:\/\/.*\.jpg/);
    });

    it('parses a higher decimal price (iPhone 17 Pro)', () => {
        const p = parseEmagProduct(fixture('real-instock-iphone17pro.html'));
        expect(p.title).toBe('Telefon mobil Apple iPhone 17 Pro, 256GB, 5G, Silver');
        expect(p.price).toBe(6599.99);
        expect(p.inStock).toBe(true);
        expect(p.productId).toBe('273691815');
    });

    it('parses an integer price with no decimals (Galaxy S25)', () => {
        const p = parseEmagProduct(fixture('real-instock-galaxy-s25.html'));
        expect(p.price).toBe(3099);
        expect(p.oldPrice).toBeNull();
        expect(p.inStock).toBe(true);
        expect(p.productId).toBe('258330030');
    });
});

describe('parseEmagProduct — discount and stock paths', () => {
    it('computes discount % from a struck-through old price', () => {
        const p = parseEmagProduct(fixture('synthetic-discount.html'));
        expect(p.price).toBe(2499.99);
        expect(p.oldPrice).toBe(3299.99);
        // (3299.99 - 2499.99) / 3299.99 * 100 ≈ 24.24 → 24
        expect(p.discount).toBe(24);
        expect(p.inStock).toBe(true);
    });

    it('reports out of stock when no in-stock label is present', () => {
        const p = parseEmagProduct(fixture('synthetic-out-of-stock.html'));
        expect(p.price).toBe(1899);
        expect(p.inStock).toBe(false);
        expect(p.stockLabel).toBeNull();
    });
});

describe('parseEmagProduct — edge cases', () => {
    it('returns null price/discount when no [data-price] exists', () => {
        const p = parseEmagProduct('<html><body><h1>No price here</h1></body></html>');
        expect(p.price).toBeNull();
        expect(p.oldPrice).toBeNull();
        expect(p.discount).toBeNull();
        expect(p.title).toBe('No price here');
    });

    it('leaves discount null when there is a price but no old-price element', () => {
        const html = `
            <html><body>
              <h1>Plain product</h1>
              <div class="product-new-price" data-price="250"></div>
            </body></html>`;
        const p = parseEmagProduct(html);
        expect(p.price).toBe(250);
        expect(p.oldPrice).toBeNull();
        expect(p.discount).toBeNull();
    });

    it('trims surrounding whitespace from the title', () => {
        const p = parseEmagProduct('<html><body><h1>   Spaced Title   </h1></body></html>');
        expect(p.title).toBe('Spaced Title');
    });
});
