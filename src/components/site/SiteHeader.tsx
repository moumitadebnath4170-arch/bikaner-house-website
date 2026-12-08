import { useMemo, useRef, useState } from 'react';
import {
  MapPin,
  Menu,
  Moon,
  Search,
  ShoppingCart,
  Sun,
  SunMoon,
  X,
} from 'lucide-react';
import { ASSETS, BUSINESS_INFO } from '../../data/businessConfig';
import {
  formatINR,
  getCartSummary,
  type CartItem,
  type PdfProduct,
  type ThemeMode,
} from '../../utils/auditLogic';
import type { SitePageId } from '../../utils/siteRouter';

interface SiteHeaderProps {
  activePage: SitePageId;
  themeMode: ThemeMode;
  cart: readonly CartItem[];
  products: readonly PdfProduct[];
  onNavigate: (
    page: Exclude<SitePageId, 'not-found'>,
    options?: { query?: string; category?: string }
  ) => void;
  onThemeModeChange: (mode: ThemeMode) => void;
  onQuickAddProduct: (product: PdfProduct, sourceRect?: DOMRect) => void;
}

const NAV_LINKS: Array<{ id: Exclude<SitePageId, 'not-found'>; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'products', label: 'Products' },
  { id: 'about', label: 'About Us' },
  { id: 'rewards', label: 'Rewards' },
  { id: 'contact', label: 'Contact' },
];

export function SiteHeader({
  activePage,
  themeMode,
  cart,
  products,
  onNavigate,
  onThemeModeChange,
  onQuickAddProduct,
}: SiteHeaderProps) {
  const [searchInput, setSearchInput] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const blurTimeoutRef = useRef<number | null>(null);
  const cartSummary = getCartSummary(cart);

  const suggestions = useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    if (q.length < 2) return [];
    const tokens = q.split(/\s+/).filter(Boolean);
    const matches: PdfProduct[] = [];
    for (const p of products) {
      const hay = `${p.name} ${p.category}`.toLowerCase();
      if (tokens.every((t) => hay.includes(t))) {
        matches.push(p);
        if (matches.length >= 6) break;
      }
    }
    return matches;
  }, [products, searchInput]);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    setSearchFocused(false);
    setMobileMenuOpen(false);
    onNavigate('products', { query: trimmed, category: 'All' });
  };

  return (
    <header
      data-testid="site-header"
      className="sticky top-0 z-40 border-b border-neutral-200/90 bg-white/95 backdrop-blur-md dark:border-neutral-800 dark:bg-[#111113]/95"
    >
      {/* Slim Top Utility Strip (Desktop only) */}
      <div className="hidden border-b border-neutral-100 bg-neutral-50/80 text-[11px] text-neutral-600 dark:border-neutral-800/80 dark:bg-[#0C0C0E] dark:text-neutral-400 sm:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-1.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 font-medium text-[#171717] dark:text-neutral-200">
              <MapPin className="h-3 w-3 text-[#BD2938]" />
              Krishna Nagar, Agartala · Home Delivery (₹20 within 2 km) &amp; Free Store Pickup
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span>{BUSINESS_INFO.hoursSummary}</span>
            <a
              href={`tel:${BUSINESS_INFO.phone.replace(/\s+/g, '')}`}
              className="font-semibold text-[#171717] hover:text-[#BD2938] dark:text-neutral-200 dark:hover:text-[#F87171]"
            >
              {BUSINESS_INFO.phone}
            </a>
          </div>
        </div>
      </div>

      {/* Main Header Bar */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2 sm:gap-4 sm:px-6 sm:py-2.5 lg:px-8">
        {/* Official Bikaner House Logo */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            setMobileMenuOpen(false);
            onNavigate('home');
          }}
          className="flex shrink-0 items-center gap-2.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BD2938]"
          aria-label="Bikaner House Home"
        >
          <div className="h-10 w-12 overflow-hidden rounded-md bg-white p-0.5 ring-1 ring-neutral-200 sm:h-11 sm:w-14">
            <img
              src={ASSETS.logo}
              alt="Bikaner House Official Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="leading-tight">
            <div className="font-display text-sm font-extrabold tracking-tight text-[#171717] dark:text-white sm:text-base">
              {BUSINESS_INFO.name}
            </div>
            <div className="hidden text-[11px] font-medium text-neutral-500 dark:text-neutral-400 md:block">
              {BUSINESS_INFO.tagline}
            </div>
          </div>
        </a>

        {/* Desktop Search Bar with Autocomplete */}
        <div className="relative hidden max-w-md flex-1 lg:block">
          <form onSubmit={submitSearch} role="search" aria-label="Search Bikaner House products">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3 h-4 w-4 text-neutral-400" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onFocus={() => {
                  if (blurTimeoutRef.current) window.clearTimeout(blurTimeoutRef.current);
                  setSearchFocused(true);
                }}
                onBlur={() => {
                  blurTimeoutRef.current = window.setTimeout(() => setSearchFocused(false), 180);
                }}
                placeholder="Search 3,805 groceries, snacks, dairy..."
                aria-label="Search products"
                className="w-full rounded-lg border border-neutral-200 bg-neutral-50 py-2 pr-20 pl-9 text-xs text-[#171717] placeholder:text-neutral-400 transition focus:border-[#BD2938] focus:bg-white focus:outline-none dark:border-neutral-700 dark:bg-[#19191D] dark:text-white dark:focus:bg-[#1E1E24]"
              />
              <button
                type="submit"
                className="absolute right-1 rounded-md bg-[#BD2938] px-3 py-1 text-[11px] font-semibold text-white transition hover:bg-[#9D1F2C]"
              >
                Search
              </button>
            </div>
          </form>

          {searchFocused && suggestions.length > 0 && (
            <div className="absolute right-0 left-0 top-full z-50 mt-1.5 overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl dark:border-neutral-700 dark:bg-[#18181B]">
              <div className="border-b border-neutral-100 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
                Matching Products
              </div>
              <ul className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {suggestions.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 hover:bg-neutral-50 dark:hover:bg-[#222228]"
                  >
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setSearchFocused(false);
                        setSearchInput(item.name);
                        onNavigate('products', { query: item.name });
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="truncate text-xs font-semibold text-[#171717] dark:text-white">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        {item.category} ·{' '}
                        <span className="font-semibold text-[#BD2938] dark:text-[#F87171]">
                          {formatINR(item.salePrice)}
                        </span>
                      </div>
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        onQuickAddProduct(item, e.currentTarget.getBoundingClientRect());
                      }}
                      className="shrink-0 rounded-md bg-[#BD2938] px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#9D1F2C]"
                    >
                      + Add
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Desktop Primary Navigation */}
        <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => {
            const isActive = activePage === link.id;
            return (
              <a
                key={link.id}
                href={link.id === 'home' ? '/' : `/${link.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(link.id);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                  isActive
                    ? 'bg-[#BD2938]/10 text-[#BD2938] dark:bg-[#BD2938]/20 dark:text-[#F87171]'
                    : 'text-neutral-700 hover:bg-neutral-100 hover:text-[#171717] dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-white'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Right Controls: Theme Toggle + Live Cart Button + Mobile Menu */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Light / Dark / System Theme Toggle */}
          <div
            role="group"
            aria-label="Theme selector"
            className="inline-flex rounded-lg border border-neutral-200 bg-neutral-100 p-0.5 dark:border-neutral-800 dark:bg-[#1B1B1F]"
          >
            {(
              [
                ['light', 'Light mode', Sun],
                ['dark', 'Dark mode', Moon],
                ['system', 'Default device theme', SunMoon],
              ] as const
            ).map(([mode, label, Icon]) => (
              <button
                key={mode}
                type="button"
                aria-label={label}
                aria-pressed={themeMode === mode}
                title={label}
                onClick={() => onThemeModeChange(mode)}
                className={`flex h-7 w-7 items-center justify-center rounded-md transition ${
                  themeMode === mode
                    ? 'bg-white text-[#BD2938] shadow-xs dark:bg-[#2C2C32] dark:text-white'
                    : 'text-neutral-500 hover:text-[#171717] dark:text-neutral-400 dark:hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>

          {/* Live Cart Button */}
          <a
            href="/cart"
            data-testid="header-cart-button"
            onClick={(e) => {
              e.preventDefault();
              setMobileMenuOpen(false);
              onNavigate('cart');
            }}
            aria-label={`Shopping cart, ${cartSummary.totalItems} items`}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition sm:px-3 ${
              activePage === 'cart'
                ? 'border-[#BD2938] bg-[#BD2938] text-white'
                : 'border-neutral-200 bg-white text-[#171717] hover:border-[#BD2938] dark:border-neutral-700 dark:bg-[#1B1B1F] dark:text-white'
            }`}
          >
            <ShoppingCart
              className={`h-3.5 w-3.5 ${
                activePage === 'cart' ? 'text-white' : 'text-[#BD2938]'
              }`}
            />
            <span data-testid="header-cart-count" className="tabular-nums font-bold">
              {cartSummary.totalItems}
            </span>
            {cartSummary.totalItems > 0 && (
              <span
                className={`hidden tabular-nums sm:inline ${
                  activePage === 'cart' ? 'text-white/90' : 'text-neutral-500 dark:text-neutral-400'
                }`}
              >
                · {formatINR(cartSummary.subtotal)}
              </span>
            )}
          </a>

          {/* Mobile Drawer Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-[#171717] dark:border-neutral-700 dark:bg-[#1B1B1F] dark:text-white md:hidden"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Collapsible Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          data-testid="mobile-nav-drawer"
          className="border-t border-neutral-200 bg-white px-4 py-3 dark:border-neutral-800 dark:bg-[#141417] md:hidden"
        >
          <nav aria-label="Mobile navigation" className="grid grid-cols-2 gap-1.5">
            {NAV_LINKS.map((link) => {
              const isActive = activePage === link.id;
              return (
                <a
                  key={link.id}
                  href={link.id === 'home' ? '/' : `/${link.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    setMobileMenuOpen(false);
                    onNavigate(link.id);
                  }}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                    isActive
                      ? 'bg-[#BD2938] text-white'
                      : 'bg-neutral-50 text-[#171717] dark:bg-[#1D1D22] dark:text-neutral-200'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>
          <div className="mt-3 flex items-center justify-between border-t border-neutral-100 pt-2.5 text-[11px] text-neutral-600 dark:border-neutral-800 dark:text-neutral-400">
            <span>{BUSINESS_INFO.hoursSummary}</span>
            <a
              href={`tel:${BUSINESS_INFO.phone.replace(/\s+/g, '')}`}
              className="font-semibold text-[#BD2938] dark:text-[#F87171]"
            >
              Call {BUSINESS_INFO.phone}
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
