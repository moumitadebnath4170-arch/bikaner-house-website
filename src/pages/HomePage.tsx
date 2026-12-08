import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Clock,
  Coffee,
  Cookie,
  CupSoda,
  ExternalLink,
  Home,
  Mail,
  MapPin,
  Package,
  Phone,
  Search,
  ShoppingBasket,
  Sparkles,
  Store,
  Truck,
} from 'lucide-react';
import { BUSINESS_INFO } from '../data/businessConfig';
import {
  HOMEPAGE_FEATURED_PRODUCTS,
  resolveFeaturedPdfProduct,
} from '../data/featuredProducts';
import {
  hasBlockingAnomaly,
  type CartItem,
  type PdfProduct,
} from '../utils/auditLogic';
import type { SitePageId } from '../utils/siteRouter';
import { MascotCartVisual } from '../components/MascotCartVisual';
import { FeaturedPhotoProductCard } from '../components/wireframes/FeaturedPhotoProductCard';
import { TextOnlyProductCard } from '../components/wireframes/TextOnlyProductCard';

interface HomePageProps {
  products: readonly PdfProduct[];
  cart: readonly CartItem[];
  reducedMotion: boolean;
  onAdd: (product: PdfProduct, qty: number, sourceRect?: DOMRect) => void;
  onIncrement: (productId: number) => void;
  onDecrement: (productId: number) => void;
  onSelectProduct: (rect: DOMRect) => void;
  onNavigate: (
    page: Exclude<SitePageId, 'not-found'>,
    options?: { query?: string; category?: string }
  ) => void;
  onOpenChat: () => void;
}

const FEATURED_CATEGORIES = [
  { name: 'Groceries & Staples', icon: ShoppingBasket, subtitle: 'Atta, rice, pulses & oils' },
  { name: 'Snacks & Namkeen', icon: Package, subtitle: 'Chips, bhujia & mixtures' },
  { name: 'Biscuits, Cookies & Bakery', icon: Cookie, subtitle: 'Tea-time biscuits & rusks' },
  { name: 'Tea, Coffee & Health Drinks', icon: Coffee, subtitle: 'Tea leaves, coffee & malt' },
  { name: 'Dairy & Beverages', icon: CupSoda, subtitle: 'Milk, butter, juices & drinks' },
  { name: 'Personal Care', icon: Sparkles, subtitle: 'Soaps, oral & hair care' },
  { name: 'Household Essentials', icon: Home, subtitle: 'Cleaners, dishwash & laundry' },
  { name: 'Breakfast, Dry Fruits & Nutrition', icon: Award, subtitle: 'Noodles, oats & cereals' },
];

export function HomePage({
  products,
  cart,
  reducedMotion,
  onAdd,
  onIncrement,
  onDecrement,
  onSelectProduct,
  onNavigate,
  onOpenChat,
}: HomePageProps) {
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [heroSearch, setHeroSearch] = useState('');

  useEffect(() => {
    const onResize = () => setIsMobileViewport(window.innerWidth < 768);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const catalogueById = useMemo(
    () => new Map<number, PdfProduct>(products.map((p) => [p.id, p])),
    [products]
  );

  const featuredIds = useMemo(
    () => new Set<number>(HOMEPAGE_FEATURED_PRODUCTS.map((p) => p.productId)),
    []
  );

  const featuredEntries = useMemo(
    () =>
      HOMEPAGE_FEATURED_PRODUCTS.map((spec) => ({
        spec,
        product: resolveFeaturedPdfProduct(spec, catalogueById),
      })),
    [catalogueById]
  );

  const cartQtyById = useMemo(
    () => new Map<number, number>(cart.map((c) => [c.product.id, c.quantity])),
    [cart]
  );

  const moreEssentials = useMemo(() => {
    const clean = products.filter(
      (p) => !featuredIds.has(p.id) && !hasBlockingAnomaly(p.flags) && p.salePrice > 0
    );
    return clean.slice(0, 8);
  }, [products, featuredIds]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigate('products', { query: heroSearch.trim(), category: 'All' });
  };

  return (
    <div data-testid="homepage-root" className="space-y-8 pb-6 sm:space-y-12">
      {/* 1. HERO SECTION — Mobile: 3D Mascot -> Dialogue -> Heading -> Description -> Search */}
      <section className="border-b border-neutral-200/80 bg-gradient-to-b from-[#FFF7F6] via-white to-white dark:border-neutral-800/80 dark:from-[#1B1113] dark:via-[#121215] dark:to-[#121215]">
        <div
          className={`mx-auto max-w-7xl ${
            isMobileViewport
              ? 'flex flex-col items-center gap-3 px-4 pt-3 pb-5'
              : 'grid items-center gap-8 px-6 py-10 lg:grid-cols-12 lg:px-8 lg:py-12'
          }`}
        >
          {/* Main 3D Mascot & Dialogue Bubble (FIRST on mobile!) */}
          <div
            data-testid="homepage-hero-mascot-block"
            className={`flex w-full items-center justify-center ${
              isMobileViewport ? 'order-1' : 'order-2 lg:col-span-5'
            }`}
          >
            <MascotCartVisual
              cart={cart}
              reducedMotion={reducedMotion}
              enableTalkingDialogue
              dialoguePosition={isMobileViewport ? 'bottom' : 'top'}
              dialogueContext={cart.length > 0 ? 'cart_filling' : 'homepage'}
              showInteractiveControls
              onOpenChat={onOpenChat}
            />
          </div>

          {/* Main Shopping Heading, Supporting Description & Search */}
          <div
            className={`${
              isMobileViewport
                ? 'order-2 flex w-full flex-col items-center space-y-2.5 text-center'
                : 'order-1 space-y-4 text-left lg:col-span-7'
            }`}
          >
            <h1
              data-testid="homepage-main-heading"
              className={`font-display font-extrabold tracking-tight text-[#171717] dark:text-white ${
                isMobileViewport
                  ? 'text-2xl leading-tight'
                  : 'text-4xl leading-[1.12] xl:text-5xl'
              }`}
            >
              Everything You Need,{' '}
              <span className="text-[#BD2938] dark:text-[#F87171]">All in One Place.</span>
            </h1>

            <p
              data-testid="homepage-supporting-description"
              className={`max-w-xl text-neutral-600 dark:text-neutral-300 ${
                isMobileViewport ? 'text-xs leading-relaxed' : 'text-sm leading-relaxed sm:text-base'
              }`}
            >
              Shop 3,805 everyday groceries, snacks, beverages, dairy, personal care, and household
              essentials from <strong>{BUSINESS_INFO.name}</strong> in Krishna Nagar, Agartala —
              with Home Delivery and Free Store Pickup.
            </p>

            {/* Primary Search Bar (visible directly under description on mobile, and clean quick search on desktop) */}
            <form
              data-testid="homepage-mobile-search"
              onSubmit={handleSearchSubmit}
              role="search"
              aria-label="Search Bikaner House catalogue"
              className={`w-full ${isMobileViewport ? 'pt-1' : 'max-w-lg pt-1'}`}
            >
              <div className="relative flex items-center">
                <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-neutral-400" />
                <input
                  type="search"
                  value={heroSearch}
                  onChange={(e) => setHeroSearch(e.target.value)}
                  placeholder="Search rice, atta, Maggi, tea, soap..."
                  aria-label="Search store products"
                  className="w-full rounded-xl border border-neutral-300 bg-white py-2.5 pr-24 pl-10 text-xs text-[#171717] shadow-xs placeholder:text-neutral-400 focus:border-[#BD2938] focus:outline-none dark:border-neutral-700 dark:bg-[#19191E] dark:text-white sm:text-sm"
                />
                <button
                  type="submit"
                  className="absolute right-1.5 rounded-lg bg-[#BD2938] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#9D1F2C]"
                >
                  Search
                </button>
              </div>
            </form>

            {/* Primary CTA Buttons */}
            <div
              className={`flex flex-wrap items-center gap-2.5 pt-1 ${
                isMobileViewport ? 'justify-center' : 'justify-start'
              }`}
            >
              <button
                type="button"
                onClick={() => onNavigate('products')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#BD2938] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#9D1F2C] sm:text-sm"
              >
                Shop All Products
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('rewards')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-xs font-semibold text-[#171717] transition hover:border-[#BD2938] hover:text-[#BD2938] dark:border-neutral-700 dark:bg-[#19191E] dark:text-neutral-100 sm:text-sm"
              >
                <Award className="h-4 w-4 text-[#BD2938]" />
                Bikaner Rewards
              </button>
            </div>

            {/* Delivery & Pickup Quick Trust Row */}
            <div
              className={`flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-1 text-xs font-medium text-neutral-600 dark:text-neutral-300 ${
                isMobileViewport ? 'justify-center text-[11px]' : 'justify-start'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5 text-[#BD2938]" />
                Home Delivery (₹20 within 2 km)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Store className="h-3.5 w-3.5 text-[#BD2938]" />
                Free Store Pickup (₹0)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#BD2938]" />
                9 AM – 11 PM Daily
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. SHOP BY CATEGORY */}
      <section
        data-testid="homepage-categories-section"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-extrabold text-[#171717] dark:text-white sm:text-xl">
              Shop by Category
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Browse everyday departments from our verified Agartala store catalogue.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('products')}
            className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-[#BD2938] hover:underline dark:text-[#F87171]"
          >
            View All
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3.5">
          {FEATURED_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => onNavigate('products', { category: cat.name })}
                className="group flex items-start gap-2.5 rounded-xl border border-neutral-200 bg-white p-3 text-left transition hover:border-[#BD2938] hover:shadow-sm dark:border-neutral-800 dark:bg-[#17171A] dark:hover:border-[#BD2938] sm:p-4"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#BD2938]/10 text-[#BD2938] transition group-hover:bg-[#BD2938] group-hover:text-white dark:bg-[#BD2938]/20 dark:text-[#F87171]">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="line-clamp-2 text-xs font-bold text-[#171717] dark:text-white sm:text-sm">
                    {cat.name}
                  </div>
                  <div className="mt-0.5 line-clamp-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                    {cat.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. FEATURED EVERYDAY PRODUCTS (Exact 7 Products With Supplied Photographs) */}
      <section
        data-testid="homepage-featured-products"
        className="mx-auto max-w-7xl scroll-mt-20 px-4 sm:px-6 lg:px-8"
      >
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-extrabold text-[#171717] dark:text-white sm:text-xl">
              Featured Everyday Essentials
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Popular daily staples with authentic packaging photos and verified Bikaner House
              pricing.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('products')}
            className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-[#BD2938] hover:underline dark:text-[#F87171]"
          >
            All 3,805 Products
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div
          className={
            isMobileViewport
              ? 'flex flex-col gap-2.5'
              : 'grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4'
          }
        >
          {featuredEntries.map(({ spec, product }) => (
            <FeaturedPhotoProductCard
              key={spec.productId}
              spec={spec}
              product={product}
              inCartQty={cartQtyById.get(product.id) ?? 0}
              onAdd={onAdd}
              onIncrement={onIncrement}
              onDecrement={onDecrement}
              onSelectProduct={onSelectProduct}
              mobileLayout={isMobileViewport}
            />
          ))}
        </div>
      </section>

      {/* 4. ADDITIONAL TEXT-ONLY CATALOGUE PRODUCTS (Strictly Zero Photos) */}
      <section
        data-testid="homepage-more-essentials"
        className="mx-auto max-w-7xl scroll-mt-20 px-4 sm:px-6 lg:px-8"
      >
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-extrabold text-[#171717] dark:text-white sm:text-xl">
              More Everyday Essentials
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Quick-add text catalogue from our store inventory — clear brand, pack size, and
              pricing.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('products')}
            className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-[#BD2938] hover:underline dark:text-[#F87171]"
          >
            Browse Full Catalogue
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div
          className={
            isMobileViewport
              ? 'flex flex-col gap-2'
              : 'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4'
          }
        >
          {moreEssentials.map((product) => (
            <TextOnlyProductCard
              key={product.id}
              product={product}
              inCartQty={cartQtyById.get(product.id) ?? 0}
              onAdd={onAdd}
              onIncrement={onIncrement}
              onDecrement={onDecrement}
              onSelectProduct={onSelectProduct}
              compact
              mobileListLayout={isMobileViewport}
            />
          ))}
        </div>
      </section>

      {/* 5. BIKANER REWARDS SUMMARY BANNER */}
      <section
        data-testid="homepage-rewards-section"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col justify-between gap-5 rounded-2xl border border-[#BD2938]/20 bg-gradient-to-r from-[#FFF5F5] via-white to-[#FFF8F6] p-5 dark:border-[#BD2938]/30 dark:from-[#231215] dark:via-[#18181B] dark:to-[#1C1214] sm:flex-row sm:items-center sm:p-7">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#BD2938] dark:text-[#F87171]">
              <Award className="h-4 w-4" />
              Bikaner Rewards
            </div>
            <h2 className="font-display text-lg font-extrabold text-[#171717] dark:text-white sm:text-2xl">
              Earn 1 Point for Every ₹50 on Orders Above ₹100
            </h2>
            <p className="max-w-2xl text-xs leading-relaxed text-neutral-600 dark:text-neutral-300 sm:text-sm">
              Calculated on eligible product purchases after discounts (excluding delivery charges).
              Each point remains valid for 3 calendar months from the credit date.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('rewards')}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#BD2938] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#9D1F2C] sm:text-sm"
          >
            Learn More
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* 6. DELIVERY, PICKUP & STORE CONTACT OVERVIEW */}
      <section className="mx-auto grid max-w-7xl gap-4 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-3 lg:px-8">
        <div className="rounded-xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-[#17171A]">
          <Truck className="mb-2.5 h-5 w-5 text-[#BD2938]" />
          <h3 className="font-display text-sm font-bold text-[#171717] dark:text-white">
            Home Delivery in Agartala
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
            Flat <strong>₹20</strong> within 2 km of our Krishna Nagar store. For locations beyond 2
            km, extra distance charges are confirmed with the customer before dispatch.
          </p>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-[#17171A]">
          <Store className="mb-2.5 h-5 w-5 text-[#BD2938]" />
          <h3 className="font-display text-sm font-bold text-[#171717] dark:text-white">
            Free Store Pickup (₹0)
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
            Order online and collect your packed essentials directly from Ground Floor, Roodraksh
            Kamalkali, Ramnagar 03, TG Rd, Krishna Nagar at zero delivery cost.
          </p>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-[#17171A] sm:col-span-2 lg:col-span-1">
          <MapPin className="mb-2.5 h-5 w-5 text-[#BD2938]" />
          <h3 className="font-display text-sm font-bold text-[#171717] dark:text-white">
            Need Help or Directions?
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
            Open daily 9 AM – 11 PM. Call/WhatsApp <strong>{BUSINESS_INFO.phone}</strong> or email{' '}
            <strong>{BUSINESS_INFO.email}</strong>.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={BUSINESS_INFO.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-[11px] font-semibold text-[#171717] hover:border-[#BD2938] hover:text-[#BD2938] dark:border-neutral-700 dark:text-neutral-200"
            >
              Google Maps
              <ExternalLink className="h-3 w-3" />
            </a>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-[11px] font-semibold text-[#171717] hover:border-[#BD2938] hover:text-[#BD2938] dark:border-neutral-700 dark:text-neutral-200"
            >
              <Mail className="h-3 w-3 text-[#BD2938]" />
              Contact Us
            </button>
            <a
              href={`tel:${BUSINESS_INFO.phone.replace(/\s+/g, '')}`}
              className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-[11px] font-semibold text-[#171717] hover:border-[#BD2938] hover:text-[#BD2938] dark:border-neutral-700 dark:text-neutral-200"
            >
              <Phone className="h-3 w-3 text-[#BD2938]" />
              Call Store
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
