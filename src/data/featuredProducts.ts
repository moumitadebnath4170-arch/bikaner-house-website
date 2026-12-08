import type { PdfProduct } from '../utils/auditLogic';

export interface HomepageFeaturedProductSpec {
  /** Exact matching row ID from src/data/pdfProducts.json */
  productId: number;
  /** Exact display name from daily_use_products.pdf */
  displayName: string;
  /** Verified product brand */
  brand: string;
  /** Exact pack size from daily_use_products.pdf */
  packSize: string;
  /** Exact MRP from daily_use_products.pdf */
  mrp: number;
  /** Exact selling price from daily_use_products.pdf */
  salePrice: number;
  /** Category for cart visual mapping & filtering */
  category: string;
  /** Authentic product photograph extracted natively from daily_use_products.pdf */
  imageUrl: string;
  /** Native pixel dimensions (never upscaled beyond native clarity) */
  nativeWidth: number;
  nativeHeight: number;
  /** Alt text describing the genuine packaging */
  imageAlt: string;
}

const ASSET_BASE =
  (typeof import.meta !== 'undefined' &&
    (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL) ||
  '/';

const productAsset = (filename: string): string =>
  `${ASSET_BASE.endsWith('/') ? ASSET_BASE : `${ASSET_BASE}/`}assets/products/${filename}`;

/**
 * Exact seven everyday featured products supplied in daily_use_products.pdf.
 * Do NOT modify prices or add random products to this list without owner approval.
 */
export const HOMEPAGE_FEATURED_PRODUCTS: readonly HomepageFeaturedProductSpec[] = [
  {
    productId: 1998,
    displayName: 'Maggi 2 Minute Noodles',
    brand: 'Maggi',
    packSize: '420 gm',
    mrp: 84.0,
    salePrice: 84.0,
    category: 'Breakfast, Dry Fruits & Nutrition',
    imageUrl: productAsset('maggi-2-minute-noodles-420gm.png'),
    nativeWidth: 135,
    nativeHeight: 135,
    imageAlt: 'Maggi 2 Minute Noodles 420 gm yellow family pack',
  },
  {
    productId: 3407,
    displayName: 'Tata Tea Gold',
    brand: 'Tata Tea',
    packSize: '250 gm',
    mrp: 135.0,
    salePrice: 128.0,
    category: 'Tea, Coffee & Health Drinks',
    imageUrl: productAsset('tata-tea-gold-250gm.png'),
    nativeWidth: 179,
    nativeHeight: 179,
    imageAlt: 'Tata Tea Gold 250 gm pack with 15% long leaves',
  },
  {
    productId: 772,
    displayName: 'Colgate Strong Teeth',
    brand: 'Colgate',
    packSize: '150 gm',
    mrp: 100.0,
    salePrice: 97.14,
    category: 'Personal Care',
    imageUrl: productAsset('colgate-strong-teeth-150gm.png'),
    nativeWidth: 179,
    nativeHeight: 179,
    imageAlt: 'Colgate Strong Teeth 150 gm anticavity toothpaste box',
  },
  {
    productId: 1846,
    displayName: 'Lifebuoy Handwash',
    brand: 'Lifebuoy',
    packSize: '190 ml',
    mrp: 95.0,
    salePrice: 83.9,
    category: 'Personal Care',
    imageUrl: productAsset('lifebuoy-handwash-190ml.png'),
    nativeWidth: 179,
    nativeHeight: 179,
    imageAlt: 'Lifebuoy Total 10 germ protection handwash 190 ml pump bottle',
  },
  {
    productId: 1986,
    displayName: 'Lux Radiant Glow Soap',
    brand: 'Lux',
    packSize: '75 gm',
    mrp: 20.0,
    salePrice: 19.05,
    category: 'Personal Care',
    imageUrl: productAsset('lux-radiant-glow-soap-75gm.png'),
    nativeWidth: 155,
    nativeHeight: 207,
    imageAlt: 'Lux Radiant Glow Rose Vitamin C and E soap bar 75 gm',
  },
  {
    productId: 2721,
    displayName: 'Parle-G Biscuit',
    brand: 'Parle',
    packSize: '250 gm',
    mrp: 30.0,
    salePrice: 28.57,
    category: 'Biscuits, Cookies & Bakery',
    imageUrl: productAsset('parle-g-biscuit-250gm.png'),
    nativeWidth: 219,
    nativeHeight: 146,
    imageAlt: 'Parle-G Original Gluco Biscuits 250 gm pack',
  },
  {
    productId: 3655,
    displayName: 'Vim Liquid',
    brand: 'Vim',
    packSize: '200 ml',
    mrp: 25.0,
    salePrice: 21.19,
    category: 'Household Essentials',
    imageUrl: productAsset('vim-liquid-200ml.png'),
    nativeWidth: 135,
    nativeHeight: 135,
    imageAlt: 'Vim Lemon Dishwash Liquid 200 ml refill pouch',
  },
] as const;

/**
 * Converts a featured product spec into a Cart-compatible PdfProduct record,
 * preserving the exact supplied prices from daily_use_products.pdf.
 */
export function resolveFeaturedPdfProduct(
  spec: HomepageFeaturedProductSpec,
  catalogueById: ReadonlyMap<number, PdfProduct>
): PdfProduct {
  const existing = catalogueById.get(spec.productId);
  return {
    id: spec.productId,
    page: existing?.page ?? 1,
    name: `${spec.displayName} ${spec.packSize}`,
    category: existing?.category ?? spec.category,
    mrp: spec.mrp,
    salePrice: spec.salePrice,
    pdfDiscount:
      spec.mrp > spec.salePrice
        ? `${(((spec.mrp - spec.salePrice) / spec.mrp) * 100).toFixed(1)}%`
        : '0.0%',
    flags: existing?.flags ?? [],
  };
}
