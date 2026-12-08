import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRoutePath,
  hydrateCartFromStorage,
  parseSiteLocation,
  serializeCartForStorage,
} from './siteRouter';
import type { PdfProduct } from './auditLogic';

const SAMPLE_PRODUCTS: PdfProduct[] = [
  {
    id: 1998,
    page: 32,
    name: 'Maggi 2 Minute Noodles 420 gm',
    category: 'Breakfast, Dry Fruits & Nutrition',
    mrp: 84,
    salePrice: 84,
    pdfDiscount: '0.0%',
    flags: [],
  },
  {
    id: 3407,
    page: 54,
    name: 'Tata Tea Gold 250 gm',
    category: 'Tea, Coffee & Health Drinks',
    mrp: 135,
    salePrice: 128,
    pdfDiscount: '5.2%',
    flags: [],
  },
];

test('parseSiteLocation handles clean routes, query strings, GitHub hash routes, and 404', () => {
  assert.deepEqual(parseSiteLocation('/', '', ''), {
    page: 'home',
    query: '',
    category: 'All',
  });

  assert.deepEqual(parseSiteLocation('/products', '?q=maggi&category=Snacks', ''), {
    page: 'products',
    query: 'maggi',
    category: 'Snacks',
  });

  assert.deepEqual(parseSiteLocation('/my-first-website/about', '', ''), {
    page: 'about',
    query: '',
    category: 'All',
  });

  assert.deepEqual(parseSiteLocation('/my-first-website/', '', '#/rewards'), {
    page: 'rewards',
    query: '',
    category: 'All',
  });

  assert.deepEqual(parseSiteLocation('/non-existent-page', '', ''), {
    page: 'not-found',
    query: '',
    category: 'All',
  });
});

test('buildRoutePath constructs clean URLs with optional query and category params', () => {
  assert.equal(buildRoutePath('home'), '/');
  assert.equal(
    buildRoutePath('products', { query: 'tea', category: 'Beverages' }),
    '/products?q=tea&category=Beverages'
  );
  assert.equal(buildRoutePath('cart', { useHash: true }), '#/cart');
});

test('cart serialization and hydration preserves valid items and ignores corrupted storage', () => {
  const byId = new Map<number, PdfProduct>(SAMPLE_PRODUCTS.map((p) => [p.id, p]));
  const serialized = serializeCartForStorage([
    { product: SAMPLE_PRODUCTS[0], quantity: 2 },
    { product: SAMPLE_PRODUCTS[1], quantity: 1 },
  ]);

  const hydrated = hydrateCartFromStorage(serialized, byId);
  assert.equal(hydrated.length, 2);
  assert.equal(hydrated[0].product.id, 1998);
  assert.equal(hydrated[0].quantity, 2);
  assert.equal(hydrated[1].product.id, 3407);
  assert.equal(hydrated[1].quantity, 1);

  // Corrupted JSON or unknown IDs degrade cleanly
  assert.deepEqual(hydrateCartFromStorage('not-json', byId), []);
  assert.deepEqual(
    hydrateCartFromStorage(JSON.stringify([{ productId: 999999, quantity: 3 }]), byId),
    []
  );
});
