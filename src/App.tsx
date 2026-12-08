import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { BikanerLoadingScreen } from './components/BikanerLoadingScreen';
import {
  FloatingMascotCompanion,
  type FlyToBagEvent,
  type ProductFocusEvent,
} from './components/FloatingMascotCompanion';
import { SiteFooter } from './components/site/SiteFooter';
import { SiteHeader } from './components/site/SiteHeader';
import { BUSINESS_INFO } from './data/businessConfig';
import rawPdfProducts from './data/pdfProducts.json';
import { AboutPage } from './pages/AboutPage';
import { CartCheckoutPage } from './pages/CartCheckoutPage';
import { ContactPage } from './pages/ContactPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProductsPage } from './pages/ProductsPage';
import { RewardsPage } from './pages/RewardsPage';
import {
  cartReducer,
  type CartItem,
  type PdfProduct,
  type ThemeMode,
} from './utils/auditLogic';
import type { MascotPageContext } from './utils/floatingMascotLogic';
import {
  CART_STORAGE_KEY,
  buildRoutePath,
  hydrateCartFromStorage,
  parseSiteLocation,
  serializeCartForStorage,
  type ParsedSiteRoute,
  type SitePageId,
} from './utils/siteRouter';

const ALL_PDF_PRODUCTS = rawPdfProducts as PdfProduct[];
const CATALOGUE_BY_ID = new Map<number, PdfProduct>(ALL_PDF_PRODUCTS.map((p) => [p.id, p]));

const PAGE_TITLES: Record<SitePageId, string> = {
  home: `${BUSINESS_INFO.name} — ${BUSINESS_INFO.tagline}`,
  products: `Products Catalogue — ${BUSINESS_INFO.name}`,
  about: `About Us — ${BUSINESS_INFO.name}`,
  rewards: `Bikaner Rewards — ${BUSINESS_INFO.name}`,
  cart: `Cart & Checkout — ${BUSINESS_INFO.name}`,
  contact: `Contact Us — ${BUSINESS_INFO.name}`,
  'not-found': `Page Not Found — ${BUSINESS_INFO.name}`,
};

function readInitialThemeMode(): ThemeMode {
  try {
    const saved = window.localStorage.getItem('bh-theme-mode');
    if (saved === 'light' || saved === 'dark' || saved === 'system') {
      return saved;
    }
  } catch {
    // Fallback to system preference when storage is blocked
  }
  return 'system';
}

function readInitialCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    return hydrateCartFromStorage(raw, CATALOGUE_BY_ID);
  } catch {
    return [];
  }
}

function readCurrentRoute(): ParsedSiteRoute {
  if (typeof window === 'undefined') {
    return { page: 'home', query: '', category: 'All' };
  }
  return parseSiteLocation(window.location.pathname, window.location.search, window.location.hash);
}

function isGitHubPagesSubpath(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.hostname.endsWith('github.io') ||
    window.location.pathname.toLowerCase().startsWith('/my-first-website')
  );
}

export default function App() {
  const [showInitialLoader, setShowInitialLoader] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') !== '1';
  });
  const [route, setRoute] = useState<ParsedSiteRoute>(readCurrentRoute);
  const [themeMode, setThemeMode] = useState<ThemeMode>(readInitialThemeMode);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const [chatOpen, setChatOpen] = useState(false);
  const [productFocusEvent, setProductFocusEvent] = useState<ProductFocusEvent | null>(null);
  const [flyToBagEvent, setFlyToBagEvent] = useState<FlyToBagEvent | null>(null);
  const [celebrationTick, setCelebrationTick] = useState(0);
  const eventCounterRef = useRef(0);

  // Persistent shopping cart hydrated safely from localStorage (starts empty on fresh visits)
  const [cart, dispatchCart] = useReducer(cartReducer, undefined, readInitialCart);

  // Persist cart changes to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, serializeCartForStorage(cart));
    } catch {
      // Ignore storage write errors in private browsing / restricted iframes
    }
  }, [cart]);

  // Synchronize Light / Dark / System theme with <html class="dark"> and localStorage
  useEffect(() => {
    const root = document.documentElement;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const shouldBeDark =
        themeMode === 'dark' || (themeMode === 'system' && mediaQuery.matches);
      root.classList.toggle('dark', shouldBeDark);
      root.dataset.themeMode = themeMode;
    };

    applyTheme();
    try {
      window.localStorage.setItem('bh-theme-mode', themeMode);
    } catch {
      // Ignore storage errors
    }

    const handleChange = () => {
      if (themeMode === 'system') applyTheme();
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [themeMode]);

  // Listen to browser reduced-motion preference changes
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Listen to browser back/forward navigation & GitHub Pages hash changes
  useEffect(() => {
    const syncRoute = () => setRoute(readCurrentRoute());
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  // Sync document.title for SEO & browser tab clarity
  useEffect(() => {
    document.title = PAGE_TITLES[route.page];
  }, [route.page]);

  const navigate = useCallback(
    (
      page: Exclude<SitePageId, 'not-found'>,
      options?: { query?: string; category?: string }
    ) => {
      const nextRoute: ParsedSiteRoute = {
        page,
        query: options?.query?.trim() ?? '',
        category: options?.category?.trim() || 'All',
      };
      setRoute(nextRoute);

      const useHash = isGitHubPagesSubpath();
      const targetUrl = buildRoutePath(page, {
        query: nextRoute.query,
        category: nextRoute.category,
        useHash,
      });
      try {
        if (useHash) {
          window.location.hash = targetUrl;
        } else {
          window.history.pushState({}, '', targetUrl);
        }
      } catch {
        // Ignore history restrictions
      }
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
    []
  );

  const handleAddProduct = useCallback(
    (product: PdfProduct, qty = 1, sourceRect?: DOMRect) => {
      dispatchCart({ type: 'ADD', product, quantity: qty });
      eventCounterRef.current += 1;
      const fromX = sourceRect
        ? sourceRect.left + sourceRect.width / 2
        : window.innerWidth * 0.5;
      const fromY = sourceRect
        ? sourceRect.top + sourceRect.height / 2
        : window.innerHeight * 0.5;
      setFlyToBagEvent({
        id: eventCounterRef.current,
        productName: product.name,
        category: product.category,
        fromX,
        fromY,
      });
    },
    []
  );

  const handleSelectProduct = useCallback((rect: DOMRect) => {
    eventCounterRef.current += 1;
    setProductFocusEvent({
      id: eventCounterRef.current,
      rect: {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
      },
    });
  }, []);

  const mascotPageContext: MascotPageContext = useMemo(() => {
    if (route.page === 'cart') return 'checkout';
    if (route.page === 'products') return 'products';
    return 'hero';
  }, [route.page]);

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFA] text-[#171717] dark:bg-[#0D0D0F] dark:text-neutral-100">
      {/* Initial Store Welcome Loading Screen */}
      {showInitialLoader && (
        <BikanerLoadingScreen
          reducedMotion={reducedMotion}
          onReady={() => setShowInitialLoader(false)}
        />
      )}

      {/* Official Sticky Site Header */}
      <SiteHeader
        activePage={route.page}
        themeMode={themeMode}
        cart={cart}
        products={ALL_PDF_PRODUCTS}
        onNavigate={navigate}
        onThemeModeChange={setThemeMode}
        onQuickAddProduct={(product, rect) => handleAddProduct(product, 1, rect)}
      />

      {/* Main Website Content */}
      <main className="flex-1">
        {route.page === 'home' && (
          <HomePage
            products={ALL_PDF_PRODUCTS}
            cart={cart}
            reducedMotion={reducedMotion}
            onAdd={handleAddProduct}
            onIncrement={(productId) => dispatchCart({ type: 'INCREMENT', productId })}
            onDecrement={(productId) => dispatchCart({ type: 'DECREMENT', productId })}
            onSelectProduct={handleSelectProduct}
            onNavigate={navigate}
            onOpenChat={() => setChatOpen(true)}
          />
        )}

        {route.page === 'products' && (
          <ProductsPage
            products={ALL_PDF_PRODUCTS}
            cart={cart}
            initialQuery={route.query}
            initialCategory={route.category}
            onAdd={handleAddProduct}
            onIncrement={(productId) => dispatchCart({ type: 'INCREMENT', productId })}
            onDecrement={(productId) => dispatchCart({ type: 'DECREMENT', productId })}
            onSelectProduct={handleSelectProduct}
          />
        )}

        {route.page === 'about' && <AboutPage onNavigate={navigate} />}

        {route.page === 'rewards' && <RewardsPage onNavigate={navigate} />}

        {route.page === 'cart' && (
          <CartCheckoutPage
            cart={cart}
            onIncrement={(productId) => dispatchCart({ type: 'INCREMENT', productId })}
            onDecrement={(productId) => dispatchCart({ type: 'DECREMENT', productId })}
            onRemove={(productId) => dispatchCart({ type: 'REMOVE', productId })}
            onClearCart={() => dispatchCart({ type: 'CLEAR' })}
            onOrderConfirmed={() => setCelebrationTick((c) => c + 1)}
            onNavigate={navigate}
          />
        )}

        {route.page === 'contact' && <ContactPage />}

        {route.page === 'not-found' && <NotFoundPage onNavigate={navigate} />}
      </main>

      {/* Official Bikaner House Business Footer */}
      <SiteFooter onNavigate={navigate} />

      {/* Roaming 3D Companion Mascot + Always-Visible Bottom-Right AI Shopping Assistant */}
      <FloatingMascotCompanion
        cart={cart}
        allProducts={ALL_PDF_PRODUCTS}
        pageContext={mascotPageContext}
        chatOpen={chatOpen}
        onChatOpenChange={setChatOpen}
        reducedMotionOverride={reducedMotion}
        productFocusEvent={productFocusEvent}
        flyToBagEvent={flyToBagEvent}
        celebrationTick={celebrationTick}
        onAddProductFromChat={(product, rect) => handleAddProduct(product, 1, rect)}
      />
    </div>
  );
}
