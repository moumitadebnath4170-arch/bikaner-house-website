export type AuditFlag =
  | 'GST_EXCLUSIVE_SUSPECT'
  | 'SALE_EXCEEDS_MRP'
  | 'EXTREME_DISCOUNT_GT_50'
  | 'NOT_FOR_SALE'
  | 'NEAR_DUPLICATE'
  | 'EXACT_DUPLICATE'
  | 'PDF_DIGIT_SHIFT_GLITCH'
  | 'ZERO_OR_MISSING_MRP'
  | 'ZERO_OR_MISSING_SALE'
  | 'GENERIC_PLACEHOLDER_NAME'
  | 'BARCODE_ONLY_NAME';

export interface PdfProduct {
  id: number;
  page: number;
  name: string;
  category: string;
  mrp: number;
  salePrice: number;
  pdfDiscount: string;
  flags: AuditFlag[];
}

export interface CartItem {
  product: PdfProduct;
  quantity: number;
}

export type CartAction =
  | { type: 'ADD'; product: PdfProduct; quantity?: number }
  | { type: 'INCREMENT'; productId: number }
  | { type: 'DECREMENT'; productId: number }
  | { type: 'SET_QTY'; productId: number; quantity: number }
  | { type: 'REMOVE'; productId: number }
  | { type: 'CLEAR' };

export type MascotStage = 'empty' | 'starting' | 'filling' | 'full';

export interface CartSummary {
  totalItems: number;
  uniqueItems: number;
  subtotal: number;
  mrpTotal: number;
  totalSavings: number;
  mascotStage: MascotStage;
}

export type ProductSortOption =
  | 'relevance'
  | 'name-asc'
  | 'price-asc'
  | 'price-desc'
  | 'discount-desc';

export interface ProductFilterOptions {
  query?: string;
  category?: string;
  flag?: AuditFlag | 'ALL' | 'CLEAN_ONLY' | 'ANY_FLAG';
  sortBy?: ProductSortOption;
}

export type ThemeMode = 'light' | 'dark' | 'system';

export interface FlagMeta {
  label: string;
  severity: 'critical' | 'warning' | 'info';
  description: string;
}

export const BLOCKING_FLAGS: ReadonlySet<AuditFlag> = new Set<AuditFlag>([
  'SALE_EXCEEDS_MRP',
  'ZERO_OR_MISSING_SALE',
  'ZERO_OR_MISSING_MRP',
  'NOT_FOR_SALE',
  'GENERIC_PLACEHOLDER_NAME',
  'BARCODE_ONLY_NAME',
]);

export const FLAG_METADATA: Record<AuditFlag, FlagMeta> = {
  GST_EXCLUSIVE_SUSPECT: {
    label: 'GST-Exclusive Suspect',
    severity: 'warning',
    description:
      'Discount matches an exact GST divisor (4.8%, 10.7%, or 15.3%). Confirm if Sale Price is pre-tax.',
  },
  SALE_EXCEEDS_MRP: {
    label: 'Sale > MRP',
    severity: 'critical',
    description:
      'Selling price is higher than MRP (negative PDF discount). Must be reviewed before live checkout.',
  },
  EXTREME_DISCOUNT_GT_50: {
    label: 'Extreme Discount (>50%)',
    severity: 'warning',
    description:
      'Discount exceeds 50% (often box MRP vs. single-unit sale price mismatch).',
  },
  NOT_FOR_SALE: {
    label: 'Not For Sale',
    severity: 'critical',
    description:
      'Item is explicitly labeled "(Not For Sale)" in the PDF (loose/bulk inventory).',
  },
  NEAR_DUPLICATE: {
    label: 'Near Duplicate',
    severity: 'info',
    description:
      'Normalized product name matches another row (punctuation or spacing difference, e.g., 200 ml vs 200ml).',
  },
  EXACT_DUPLICATE: {
    label: 'Exact Duplicate',
    severity: 'warning',
    description: 'Identical product name appears multiple times in the PDF.',
  },
  PDF_DIGIT_SHIFT_GLITCH: {
    label: 'PDF Digit-Shift Glitch',
    severity: 'warning',
    description:
      'MRP digit appears merged inside unit text in the source PDF (e.g., 100 m18l).',
  },
  ZERO_OR_MISSING_MRP: {
    label: 'Zero / Missing MRP',
    severity: 'critical',
    description: 'MRP is ₹0.00 in the PDF; discount cannot be calculated.',
  },
  ZERO_OR_MISSING_SALE: {
    label: 'Zero Sale Price',
    severity: 'critical',
    description: 'Sale price is ₹0.00 in the PDF; cannot be sold online without verification.',
  },
  GENERIC_PLACEHOLDER_NAME: {
    label: 'Generic "Item" Name',
    severity: 'critical',
    description: 'Placeholder title "Item" with no product identity.',
  },
  BARCODE_ONLY_NAME: {
    label: 'Barcode-Only Name',
    severity: 'critical',
    description: 'Numeric barcode used as product name instead of a readable title.',
  },
};

/**
 * Calculates discount percentage ONLY when both MRP and salePrice are valid,
 * positive numbers and salePrice is strictly less than MRP.
 * Returns null otherwise (never invents or displays negative/invalid discounts).
 */
export function calculateValidDiscount(mrp: number, salePrice: number): number | null {
  if (!Number.isFinite(mrp) || !Number.isFinite(salePrice)) return null;
  if (mrp <= 0 || salePrice <= 0) return null;
  if (salePrice >= mrp) return null;
  const mrpPaise = Math.round(mrp * 100);
  const salePaise = Math.round(salePrice * 100);
  if (mrpPaise <= 0 || salePaise >= mrpPaise) return null;
  const pct = ((mrpPaise - salePaise) / mrpPaise) * 100;
  return Math.round((pct + Number.EPSILON) * 10) / 10;
}

export function hasBlockingAnomaly(flags: readonly AuditFlag[]): boolean {
  return flags.some((flag) => BLOCKING_FLAGS.has(flag));
}

export function parsePackSize(name: string): string | null {
  const match = name.match(
    /\b(\d+(?:\.\d+)?\s*(?:kg|gm|g|ml|l|ltr|litre|pc|pcs|pack|pouch|n|units?))\b/i
  );
  return match ? match[1].replace(/\s+/g, ' ').trim() : null;
}

export function formatINR(amount: number): string {
  if (!Number.isFinite(amount)) return '₹0';
  const rounded = Math.round(amount * 100) / 100;
  const isWhole = Math.abs(rounded - Math.round(rounded)) < 0.001;
  return isWhole
    ? `₹${Math.round(rounded).toLocaleString('en-IN')}`
    : `₹${rounded.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function buildGoogleImageSearchUrl(productName: string): string {
  return `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(productName)}`;
}

export function filterAndSortProducts(
  products: readonly PdfProduct[],
  options: ProductFilterOptions
): PdfProduct[] {
  const rawQuery = (options.query ?? '').trim().toLowerCase();
  const tokens = rawQuery ? rawQuery.split(/\s+/).filter(Boolean) : [];
  const category = options.category && options.category !== 'ALL' ? options.category : null;
  const flag = options.flag && options.flag !== 'ALL' ? options.flag : null;
  const sortBy = options.sortBy ?? 'relevance';

  const filtered = products.filter((item) => {
    if (category && item.category !== category) return false;

    if (flag === 'CLEAN_ONLY') {
      if (item.flags.length > 0) return false;
    } else if (flag === 'ANY_FLAG') {
      if (item.flags.length === 0) return false;
    } else if (flag) {
      if (!item.flags.includes(flag)) return false;
    }

    if (tokens.length > 0) {
      const haystack = `${item.name} ${item.category} p${item.page} #${item.id}`.toLowerCase();
      for (const token of tokens) {
        if (!haystack.includes(token)) return false;
      }
    }
    return true;
  });

  if (sortBy === 'relevance' && tokens.length === 0) {
    return filtered;
  }

  return [...filtered].sort((a, b) => {
    if (sortBy === 'relevance' && rawQuery) {
      const aStarts = a.name.toLowerCase().startsWith(rawQuery) ? 0 : 1;
      const bStarts = b.name.toLowerCase().startsWith(rawQuery) ? 0 : 1;
      if (aStarts !== bStarts) return aStarts - bStarts;
      return a.name.localeCompare(b.name);
    }
    if (sortBy === 'name-asc') {
      return a.name.localeCompare(b.name);
    }
    if (sortBy === 'price-asc') {
      return a.salePrice - b.salePrice;
    }
    if (sortBy === 'price-desc') {
      return b.salePrice - a.salePrice;
    }
    if (sortBy === 'discount-desc') {
      const da = calculateValidDiscount(a.mrp, a.salePrice) ?? -1;
      const db = calculateValidDiscount(b.mrp, b.salePrice) ?? -1;
      return db - da;
    }
    return a.id - b.id;
  });
}

export function cartReducer(items: readonly CartItem[], action: CartAction): CartItem[] {
  switch (action.type) {
    case 'ADD': {
      const qtyToAdd = Math.max(1, Math.floor(action.quantity ?? 1));
      const existing = items.find((i) => i.product.id === action.product.id);
      if (existing) {
        return items.map((i) =>
          i.product.id === action.product.id
            ? { ...i, quantity: i.quantity + qtyToAdd }
            : i
        );
      }
      return [...items, { product: action.product, quantity: qtyToAdd }];
    }
    case 'INCREMENT':
      return items.map((i) =>
        i.product.id === action.productId ? { ...i, quantity: i.quantity + 1 } : i
      );
    case 'DECREMENT':
      return items
        .map((i) =>
          i.product.id === action.productId ? { ...i, quantity: i.quantity - 1 } : i
        )
        .filter((i) => i.quantity > 0);
    case 'SET_QTY': {
      const nextQty = Math.floor(action.quantity);
      if (nextQty <= 0) {
        return items.filter((i) => i.product.id !== action.productId);
      }
      return items.map((i) =>
        i.product.id === action.productId ? { ...i, quantity: nextQty } : i
      );
    }
    case 'REMOVE':
      return items.filter((i) => i.product.id !== action.productId);
    case 'CLEAR':
      return [];
    default:
      return [...items];
  }
}

export function getCartSummary(items: readonly CartItem[]): CartSummary {
  let totalItems = 0;
  let subtotal = 0;
  let mrpTotal = 0;
  let totalSavings = 0;

  for (const item of items) {
    const qty = item.quantity;
    totalItems += qty;
    const lineSale = item.product.salePrice * qty;
    const effectiveMrp =
      item.product.mrp >= item.product.salePrice ? item.product.mrp : item.product.salePrice;
    const lineMrp = effectiveMrp * qty;
    subtotal += lineSale;
    mrpTotal += lineMrp;
    if (item.product.mrp > item.product.salePrice && item.product.salePrice > 0) {
      totalSavings += (item.product.mrp - item.product.salePrice) * qty;
    }
  }

  let mascotStage: MascotStage = 'empty';
  if (totalItems === 0) mascotStage = 'empty';
  else if (totalItems <= 2) mascotStage = 'starting';
  else if (totalItems <= 5) mascotStage = 'filling';
  else mascotStage = 'full';

  return {
    totalItems,
    uniqueItems: items.length,
    subtotal: Math.round(subtotal * 100) / 100,
    mrpTotal: Math.round(mrpTotal * 100) / 100,
    totalSavings: Math.round(totalSavings * 100) / 100,
    mascotStage,
  };
}
