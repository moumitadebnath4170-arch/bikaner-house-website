import type { CartItem, PdfProduct } from './auditLogic';

export type SitePageId =
  | 'home'
  | 'products'
  | 'about'
  | 'rewards'
  | 'cart'
  | 'contact'
  | 'not-found';

export interface ParsedSiteRoute {
  page: SitePageId;
  query: string;
  category: string;
}

export const CART_STORAGE_KEY = 'bh-shopping-cart-v1';

const ROUTE_TO_PATH: Record<Exclude<SitePageId, 'not-found'>, string> = {
  home: '/',
  products: '/products',
  about: '/about',
  rewards: '/rewards',
  cart: '/cart',
  contact: '/contact',
};

const PATH_TO_ROUTE: Record<string, Exclude<SitePageId, 'not-found'>> = {
  '': 'home',
  '/': 'home',
  '/index.html': 'home',
  '/home': 'home',
  '/products': 'products',
  '/products.html': 'products',
  '/shop': 'products',
  '/about': 'about',
  '/about.html': 'about',
  '/about-us': 'about',
  '/rewards': 'rewards',
  '/rewards.html': 'rewards',
  '/cart': 'cart',
  '/cart.html': 'cart',
  '/checkout': 'cart',
  '/contact': 'contact',
  '/contact.html': 'contact',
  '/contact-us': 'contact',
};

/**
 * Normalizes a pathname or GitHub Pages hash route (e.g., #/products?q=maggi)
 * into a clean internal route object.
 */
export function parseSiteLocation(
  pathname: string,
  search = '',
  hash = ''
): ParsedSiteRoute {
  // Support GitHub Pages hash routing (#/products?category=Snacks)
  let effectivePath = pathname || '/';
  let effectiveSearch = search || '';

  if (hash && hash.startsWith('#/')) {
    const hashBody = hash.slice(1); // '/products?q=maggi'
    const qIdx = hashBody.indexOf('?');
    if (qIdx >= 0) {
      effectivePath = hashBody.slice(0, qIdx);
      effectiveSearch = hashBody.slice(qIdx);
    } else {
      effectivePath = hashBody;
    }
  }

  // Strip the GitHub Pages repository prefix when deployed under a project URL.
  // Keep this in sync with the repository name: /bikaner-house-website/.
  const cleanedPath = effectivePath
    .replace(/^\/(?:my-first-website|bikaner-house-website)(?=\/|$)/i, '')
    .replace(/\/+$/, '') || '/';

  const lowerPath = cleanedPath.toLowerCase();
  const page: SitePageId = PATH_TO_ROUTE[lowerPath] ?? 'not-found';

  const params = new URLSearchParams(effectiveSearch);
  const query = (params.get('q') ?? '').trim();
  const category = (params.get('category') ?? 'All').trim() || 'All';

  return { page, query, category };
}

/**
 * Builds a clean route URL string (preserving optional query/category parameters).
 */
export function buildRoutePath(
  page: Exclude<SitePageId, 'not-found'>,
  options?: { query?: string; category?: string; useHash?: boolean }
): string {
  const basePath = ROUTE_TO_PATH[page];
  const params = new URLSearchParams();

  if (options?.query && options.query.trim()) {
    params.set('q', options.query.trim());
  }
  if (options?.category && options.category !== 'All') {
    params.set('category', options.category);
  }

  const queryString = params.toString();
  const fullPath = queryString ? `${basePath}?${queryString}` : basePath;
  return options?.useHash ? `#${fullPath}` : fullPath;
}

export interface StoredCartEntry {
  productId: number;
  quantity: number;
}

/**
 * Serializes active cart items into a compact array of { productId, quantity } pairs
 * suitable for localStorage persistence without duplicating the 3,805-item catalogue.
 */
export function serializeCartForStorage(cart: readonly CartItem[]): string {
  const entries: StoredCartEntry[] = cart
    .filter((item) => Number.isInteger(item.product.id) && item.quantity > 0)
    .map((item) => ({
      productId: item.product.id,
      quantity: Math.min(99, Math.floor(item.quantity)),
    }));
  return JSON.stringify(entries);
}

/**
 * Hydrates persisted cart entries safely from localStorage JSON against the verified
 * Bikaner House product catalogue. Corrupt or unknown entries are ignored gracefully.
 */
export function hydrateCartFromStorage(
  rawJson: string | null,
  catalogueById: ReadonlyMap<number, PdfProduct>
): CartItem[] {
  if (!rawJson) return [];
  try {
    const parsed: unknown = JSON.parse(rawJson);
    if (!Array.isArray(parsed)) return [];
    const hydrated: CartItem[] = [];
    const seenIds = new Set<number>();

    for (const entry of parsed) {
      if (!entry || typeof entry !== 'object') continue;
      const productId = Number((entry as { productId?: unknown }).productId);
      const quantity = Number((entry as { quantity?: unknown }).quantity);
      if (
        !Number.isInteger(productId) ||
        !Number.isFinite(quantity) ||
        quantity <= 0 ||
        seenIds.has(productId)
      ) {
        continue;
      }
      const product = catalogueById.get(productId);
      if (!product) continue;
      seenIds.add(productId);
      hydrated.push({
        product,
        quantity: Math.min(99, Math.floor(quantity)),
      });
    }

    return hydrated;
  } catch {
    return [];
  }
}
