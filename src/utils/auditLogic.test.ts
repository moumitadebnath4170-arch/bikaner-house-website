import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  calculateValidDiscount,
  cartReducer,
  filterAndSortProducts,
  formatINR,
  getCartSummary,
  hasBlockingAnomaly,
  parsePackSize,
  type PdfProduct,
} from './auditLogic.ts';

const SAMPLE_PRODUCTS: PdfProduct[] = [
  {
    id: 46,
    page: 1,
    name: 'Amul Butter 500gm',
    category: 'Dairy & Frozen',
    mrp: 295,
    salePrice: 276.79,
    pdfDiscount: '6.2%',
    flags: [],
  },
  {
    id: 5,
    page: 1,
    name: 'Aashirvaad Atta',
    category: 'Groceries, Staples & Cooking',
    mrp: 1,
    salePrice: 55,
    pdfDiscount: '-5400.0%',
    flags: ['SALE_EXCEEDS_MRP'],
  },
  {
    id: 225,
    page: 4,
    name: 'Bikaji Bikaneri Bhujia 200 gm',
    category: 'Snacks, Namkeen & Sweets',
    mrp: 58,
    salePrice: 58,
    pdfDiscount: '0.0%',
    flags: [],
  },
  {
    id: 1,
    page: 1,
    name: '5-STAR OREO',
    category: 'Biscuits, Cookies & Bakery',
    mrp: 40,
    salePrice: 38.1,
    pdfDiscount: '4.8%',
    flags: ['GST_EXCLUSIVE_SUSPECT'],
  },
  {
    id: 28,
    page: 1,
    name: 'Almond 1 Kg (Not For Sale)',
    category: 'Breakfast, Dry Fruits & Nutrition',
    mrp: 800,
    salePrice: 1000,
    pdfDiscount: '-25.0%',
    flags: ['SALE_EXCEEDS_MRP', 'NOT_FOR_SALE'],
  },
];

describe('calculateValidDiscount', () => {
  it('computes rounded 1-decimal percentage when 0 < salePrice < mrp', () => {
    assert.equal(calculateValidDiscount(295, 276.79), 6.2);
    assert.equal(calculateValidDiscount(40, 38.1), 4.8);
    assert.equal(calculateValidDiscount(20, 10), 50);
  });

  it('returns null when salePrice >= mrp or prices are zero/negative', () => {
    assert.equal(calculateValidDiscount(58, 58), null);
    assert.equal(calculateValidDiscount(1, 55), null);
    assert.equal(calculateValidDiscount(0, 220), null);
    assert.equal(calculateValidDiscount(7, 0), null);
    assert.equal(calculateValidDiscount(-10, 5), null);
  });
});

describe('hasBlockingAnomaly', () => {
  it('detects blocking anomalies vs non-blocking warnings', () => {
    assert.equal(hasBlockingAnomaly([]), false);
    assert.equal(hasBlockingAnomaly(['GST_EXCLUSIVE_SUSPECT']), false);
    assert.equal(hasBlockingAnomaly(['SALE_EXCEEDS_MRP']), true);
    assert.equal(hasBlockingAnomaly(['NOT_FOR_SALE']), true);
    assert.equal(hasBlockingAnomaly(['ZERO_OR_MISSING_SALE']), true);
  });
});

describe('parsePackSize & formatINR', () => {
  it('extracts common grocery pack sizes cleanly', () => {
    assert.equal(parsePackSize('Amul Butter 500gm'), '500gm');
    assert.equal(parsePackSize('Bikaji Bikaneri Bhujia 200 gm'), '200 gm');
    assert.equal(parsePackSize('Almond 1 Kg (Not For Sale)'), '1 Kg');
    assert.equal(parsePackSize('5-STAR OREO'), null);
  });

  it('formats INR amounts with proper decimals only when fractional', () => {
    assert.equal(formatINR(58), '₹58');
    assert.equal(formatINR(276.79), '₹276.79');
    assert.equal(formatINR(38.1), '₹38.10');
  });
});

describe('filterAndSortProducts', () => {
  it('filters by multi-word query, category, and audit flag', () => {
    const byQuery = filterAndSortProducts(SAMPLE_PRODUCTS, { query: 'amul butter' });
    assert.equal(byQuery.length, 1);
    assert.equal(byQuery[0].id, 46);

    const byFlag = filterAndSortProducts(SAMPLE_PRODUCTS, { flag: 'SALE_EXCEEDS_MRP' });
    assert.equal(byFlag.length, 2);

    const cleanOnly = filterAndSortProducts(SAMPLE_PRODUCTS, { flag: 'CLEAN_ONLY' });
    assert.equal(cleanOnly.length, 2);

    const sortedPriceAsc = filterAndSortProducts(SAMPLE_PRODUCTS, { sortBy: 'price-asc' });
    assert.equal(sortedPriceAsc[0].id, 1);
    assert.equal(sortedPriceAsc[sortedPriceAsc.length - 1].id, 28);
  });
});

describe('cartReducer & getCartSummary mascot synchronization', () => {
  it('transitions mascot stage from empty -> starting -> filling -> full -> empty', () => {
    let cart = cartReducer([], { type: 'CLEAR' });
    assert.equal(getCartSummary(cart).mascotStage, 'empty');

    cart = cartReducer(cart, { type: 'ADD', product: SAMPLE_PRODUCTS[0], quantity: 1 });
    let summary = getCartSummary(cart);
    assert.equal(summary.totalItems, 1);
    assert.equal(summary.mascotStage, 'starting');
    assert.equal(summary.totalSavings, 18.21);

    cart = cartReducer(cart, { type: 'ADD', product: SAMPLE_PRODUCTS[2], quantity: 3 });
    summary = getCartSummary(cart);
    assert.equal(summary.totalItems, 4);
    assert.equal(summary.mascotStage, 'filling');

    cart = cartReducer(cart, { type: 'INCREMENT', productId: 46 });
    cart = cartReducer(cart, { type: 'INCREMENT', productId: 46 });
    summary = getCartSummary(cart);
    assert.equal(summary.totalItems, 6);
    assert.equal(summary.mascotStage, 'full');

    cart = cartReducer(cart, { type: 'REMOVE', productId: 46 });
    cart = cartReducer(cart, { type: 'SET_QTY', productId: 225, quantity: 0 });
    summary = getCartSummary(cart);
    assert.equal(summary.totalItems, 0);
    assert.equal(summary.mascotStage, 'empty');
    assert.equal(summary.subtotal, 0);
  });
});
