import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Coffee,
  Cookie,
  CupSoda,
  Gift,
  Home,
  Instagram,
  MapPin,
  Mail,
  MessageCircle,
  Milk,
  Package,
  Pencil,
  Phone,
  Search,
  ShieldCheck,
  ShoppingBasket,
  ShoppingCart,
  Sparkles,
  Store,
  Trash2,
  Truck,
  User,
  Utensils,
  X,
} from 'lucide-react';
import auditSummary from '../../data/auditSummary.json';
import { ASSETS, BUSINESS_INFO } from '../../data/businessConfig';
import {
  HOMEPAGE_FEATURED_PRODUCTS,
  resolveFeaturedPdfProduct,
} from '../../data/featuredProducts';
import {
  filterAndSortProducts,
  formatINR,
  getCartSummary,
  type CartItem,
  type PdfProduct,
  type ProductSortOption,
} from '../../utils/auditLogic';
import {
  DAILY_MASCOT_SCHEDULE,
  getKolkataClock,
  getSmallRoamingMascotTask,
  type MascotActivityClip,
} from '../../utils/mascotRoutineLogic';
import {
  ALL_MASCOT_EXPRESSIONS,
  type MascotExpression,
} from '../../utils/mascotExpressionLogic';
import {
  computeRewardsSummary,
  type DeliveryPricingConfig,
  type RewardTransaction,
} from '../../utils/rewardsDeliveryLogic';
import type { Mascot3DMood } from '../../three/bikanerMascot3D';
import { MascotCartVisual } from '../MascotCartVisual';
import { FeaturedPhotoProductCard } from './FeaturedPhotoProductCard';
import { TextOnlyProductCard } from './TextOnlyProductCard';

export type WireframeScreenId =
  | 'homepage'
  | 'search'
  | 'categories'
  | 'mascot'
  | 'cart'
  | 'checkout'
  | 'account'
  | 'rewards'
  | 'chatbot'
  | 'contact'
  | 'admin';

export interface RewardsAdminConfig {
  programmeActive: boolean;
  pointsRedeemable: string;
  redemptionValueInRupees: string;
  minRedemptionRequirement: string;
  redemptionLimits: string;
}

export interface StoreOrderRecord {
  orderId: string;
  customerName: string;
  fulfillment: 'delivery' | 'pickup';
  distanceKm: number | null;
  deliveryFeeInr: number | null;
  deliveryConfirmationRequired: boolean;
  eligibleProductAmount: number;
  paymentMethod: 'online' | 'cod' | 'store';
  paymentStatus: 'PAID' | 'UNPAID';
  status: 'PLACED' | 'CONFIRMED' | 'PACKED' | 'READY_FOR_PICKUP' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'CANCELLED';
  pointsEarned: number;
  createdAt: string;
}

export interface PlaceOrderInput {
  customerName: string;
  fulfillment: 'delivery' | 'pickup';
  distanceKm: number | null;
  deliveryFeeInr: number | null;
  deliveryConfirmationRequired: boolean;
  eligibleProductAmount: number;
  paymentMethod: 'online' | 'cod' | 'store';
  paymentStatus: 'PAID' | 'UNPAID';
}

export interface WireframeSharedProps {
  products: readonly PdfProduct[];
  cart: readonly CartItem[];
  reducedMotion: boolean;
  isMobileViewport: boolean;
  deliveryConfig: DeliveryPricingConfig;
  rewardsConfig: RewardsAdminConfig;
  rewardsLedger: readonly RewardTransaction[];
  storeOrders: readonly StoreOrderRecord[];
  onAdd: (product: PdfProduct, qty?: number, sourceRect?: DOMRect) => void;
  onIncrement: (productId: number) => void;
  onDecrement: (productId: number) => void;
  onRemove: (productId: number) => void;
  onClearCart: () => void;
  onNavigateScreen: (screen: WireframeScreenId) => void;
  onToggleReducedMotion: () => void;
  onUpdateDeliveryConfig: (next: DeliveryPricingConfig) => void;
  onUpdateRewardsConfig: (next: RewardsAdminConfig) => void;
  onPlaceOrder: (input: PlaceOrderInput) => {
    orderId: string;
    creditedPoints: number;
    rewardNote: string;
  };
  onUpdateOrderStatus: (orderId: string, status: StoreOrderRecord['status']) => void;
  onSelectProduct?: (rect: DOMRect) => void;
  onOpenFloatingChat?: () => void;
  onOrderConfirmCelebrate?: () => void;
}

const STORYBOARD_SAMPLE_PRODUCT_IDS = [3407, 1998, 2721, 3655];

function getCategoryIcon(categoryName: string) {
  const lower = categoryName.toLowerCase();
  if (lower.includes('personal')) return Sparkles;
  if (lower.includes('biscuit') || lower.includes('bakery')) return Cookie;
  if (lower.includes('household')) return Home;
  if (lower.includes('grocer') || lower.includes('staple')) return ShoppingBasket;
  if (lower.includes('chocolate')) return Gift;
  if (lower.includes('dairy')) return Milk;
  if (lower.includes('breakfast')) return Utensils;
  if (lower.includes('snack')) return Package;
  if (lower.includes('juice') || lower.includes('cold')) return CupSoda;
  if (lower.includes('tea') || lower.includes('coffee')) return Coffee;
  return Pencil;
}

export function StorefrontHeaderBar({
  cart,
  searchQuery,
  onSearchChange,
  onNavigateScreen,
  isMobileViewport,
  hideMobileSearch = false,
}: {
  cart: readonly CartItem[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onNavigateScreen: (screen: WireframeScreenId) => void;
  isMobileViewport: boolean;
  hideMobileSearch?: boolean;
}) {
  const summary = getCartSummary(cart);
  return (
    <header
      data-testid="storefront-header"
      className="border-b border-neutral-200 bg-white dark:border-neutral-800 dark:bg-[#121214]"
    >
      {/* Top Announcement Bar (Desktop only — keeps mobile header sleek and uncluttered) */}
      {!isMobileViewport && (
        <div className="bg-[#C62832] px-4 py-1.5 text-center text-[11px] font-semibold tracking-wide text-white">
          <span className="uppercase">{BUSINESS_INFO.tagline}</span>
          <span className="ml-3 font-normal text-white/85">
            · Home Delivery in Agartala &amp; Store Pickup ({BUSINESS_INFO.hoursSummary})
          </span>
        </div>
      )}

      {/* Main Header Row */}
      <div className={isMobileViewport ? 'px-3 py-2' : 'px-4 py-3 sm:px-6'}>
        <div className="flex items-center justify-between gap-2.5">
          {/* Exact Official Logo */}
          <button
            type="button"
            onClick={() => onNavigateScreen('homepage')}
            className="flex min-w-0 items-center gap-2 text-left"
          >
            <div
              className={`shrink-0 overflow-hidden rounded-md bg-white p-1 shadow-xs ring-1 ring-neutral-200 ${
                isMobileViewport ? 'h-9 w-12' : 'h-11 w-14'
              }`}
            >
              <img
                src={ASSETS.logo}
                alt="Bikaner House Logo"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div
                className={`font-display truncate font-bold leading-none text-[#202020] dark:text-white ${
                  isMobileViewport ? 'text-xs' : 'text-sm'
                }`}
              >
                BIKANER HOUSE
              </div>
              <div className="mt-0.5 truncate text-[10px] font-medium text-neutral-500 dark:text-neutral-400">
                Krishna Nagar, Agartala
              </div>
            </div>
          </button>

          {/* Desktop Search Bar */}
          {!isMobileViewport && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onNavigateScreen('search');
              }}
              className="relative flex max-w-md flex-1 items-center"
            >
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search 3,805 products (e.g., Amul, Maggi, Bikaji, Ariel)..."
                className="w-full rounded-l-lg border border-r-0 border-neutral-300 bg-neutral-50 py-2 pr-3 pl-3.5 text-xs text-[#202020] placeholder:text-neutral-400 focus:border-[#C62832] focus:bg-white focus:outline-none dark:border-neutral-700 dark:bg-[#1B1B1F] dark:text-white"
              />
              <button
                type="submit"
                aria-label="Search store products"
                className="flex h-[34px] items-center justify-center rounded-r-lg bg-[#C62832] px-3.5 text-white transition hover:bg-[#A51E27]"
              >
                <Search className="h-3.5 w-3.5" />
              </button>
            </form>
          )}

          {/* Header Actions */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <button
              type="button"
              aria-label="Account"
              onClick={() => onNavigateScreen('account')}
              className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-[#202020] hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800"
            >
              <User className="h-4 w-4" />
              {!isMobileViewport && <span>Account</span>}
            </button>
            {!isMobileViewport && (
              <button
                type="button"
                onClick={() => onNavigateScreen('rewards')}
                className="hidden items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-[#202020] hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800 sm:inline-flex"
              >
                <Award className="h-4 w-4 text-[#C62832]" />
                <span>Rewards</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigateScreen('cart')}
              className="relative inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#C62832] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#A51E27] whitespace-nowrap"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              <span>Cart</span>
              <span className="tabular-nums rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-bold">
                {summary.totalItems}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Search Row (Shown on secondary screens; on Homepage it sits below hero copy per mobile-first order) */}
        {isMobileViewport && !hideMobileSearch && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onNavigateScreen('search');
            }}
            className="mt-2 flex items-center"
          >
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search 3,805 daily-needs items..."
              className="h-10 w-full rounded-l-lg border border-r-0 border-neutral-300 bg-neutral-50 px-3 text-xs text-[#202020] focus:border-[#C62832] focus:outline-none dark:border-neutral-700 dark:bg-[#1B1B1F] dark:text-white"
            />
            <button
              type="submit"
              aria-label="Search mobile"
              className="flex h-10 items-center justify-center rounded-r-lg bg-[#C62832] px-3.5 text-white"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>
        )}

        {/* Clean Essential Navigation Row */}
        <nav
          aria-label="Storefront navigation"
          className={`flex items-center gap-3.5 overflow-x-auto border-t border-neutral-100 text-xs font-medium text-neutral-600 dark:border-neutral-800/80 dark:text-neutral-300 ${
            isMobileViewport ? 'mt-2 pt-1.5' : 'mt-2.5 gap-4 pt-2'
          }`}
        >
          <button
            type="button"
            onClick={() => onNavigateScreen('homepage')}
            className="min-h-[30px] shrink-0 whitespace-nowrap font-semibold text-[#C62832]"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => onNavigateScreen('categories')}
            className="min-h-[30px] shrink-0 whitespace-nowrap hover:text-[#C62832]"
          >
            {isMobileViewport ? 'Categories' : 'Categories (11)'}
          </button>
          <button
            type="button"
            onClick={() => onNavigateScreen('search')}
            className="min-h-[30px] shrink-0 whitespace-nowrap hover:text-[#C62832]"
          >
            Products
          </button>
          <button
            type="button"
            onClick={() => onNavigateScreen('rewards')}
            className="min-h-[30px] shrink-0 whitespace-nowrap hover:text-[#C62832]"
          >
            Rewards
          </button>
          <button
            type="button"
            onClick={() => onNavigateScreen('contact')}
            className="min-h-[30px] shrink-0 whitespace-nowrap hover:text-[#C62832]"
          >
            Contact
          </button>
        </nav>
      </div>
    </header>
  );
}

export function HomepageWireframe({
  products,
  cart,
  reducedMotion,
  isMobileViewport,
  rewardsLedger,
  rewardsConfig,
  onAdd,
  onIncrement,
  onDecrement,
  onNavigateScreen,
  onSelectProduct,
  onOpenFloatingChat,
  compactComparison = false,
}: WireframeSharedProps & { compactComparison?: boolean }) {
  const [headerQuery, setHeaderQuery] = useState('');
  const [moreEssentialsCount, setMoreEssentialsCount] = useState(8);
  const rewardsSummary = useMemo(
    () => computeRewardsSummary(rewardsLedger, '2026-12-08', rewardsConfig.programmeActive),
    [rewardsLedger, rewardsConfig.programmeActive]
  );

  const featuredItems = useMemo(() => {
    const catalogueById = new Map(products.map((p) => [p.id, p]));
    return HOMEPAGE_FEATURED_PRODUCTS.map((spec) => ({
      spec,
      product: resolveFeaturedPdfProduct(spec, catalogueById),
    }));
  }, [products]);

  const featuredIdSet = useMemo(
    () => new Set(HOMEPAGE_FEATURED_PRODUCTS.map((s) => s.productId)),
    []
  );

  // Real text-only everyday products directly from the 3,805-item Bikaner House PDF (strictly ZERO images)
  const moreEssentialsProducts = useMemo(() => {
    const cleanItems = filterAndSortProducts(products, {
      category: 'ALL',
      flag: 'CLEAN_ONLY',
      sortBy: 'discount-desc',
    }).filter((p) => !featuredIdSet.has(p.id) && p.salePrice > 0);
    return cleanItems;
  }, [products, featuredIdSet]);

  const mobileSearchSuggestions = useMemo(() => {
    const q = headerQuery.trim();
    if (q.length < 2) return [];
    return filterAndSortProducts(products, {
      query: q,
      category: 'ALL',
      flag: 'CLEAN_ONLY',
      sortBy: 'name-asc',
    }).slice(0, 4);
  }, [products, headerQuery]);

  const cartQtyMap = useMemo(
    () => new Map(cart.map((c) => [c.product.id, c.quantity])),
    [cart]
  );

  const isMobileLayout = isMobileViewport && !compactComparison;

  const visibleCategories = auditSummary.categories
    .filter((c) => c.name !== 'Flagged / Unidentified')
    .slice(0, compactComparison || isMobileLayout ? 6 : 8);

  const renderCategorySection = (compactMobileMode: boolean) => (
    <section
      data-testid="homepage-categories-section"
      className={
        compactMobileMode
          ? 'border-b border-neutral-100 bg-white px-3.5 py-4 dark:border-neutral-800/80 dark:bg-[#111113]'
          : 'px-4 py-6 sm:px-6'
      }
    >
      <div className={compactMobileMode ? 'mb-2.5 flex items-center justify-between' : 'mb-4 flex items-center justify-between'}>
        <div>
          <h2 className={compactMobileMode ? 'text-[15px] font-bold text-[#202020] dark:text-white' : 'text-lg font-bold text-[#202020] dark:text-white'}>
            Shop by Category
          </h2>
          {!compactMobileMode && (
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Provisional categories mapped from 3,805 PDF rows
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => onNavigateScreen('categories')}
          className="inline-flex min-h-[34px] items-center gap-1 text-xs font-semibold text-[#C62832] hover:underline whitespace-nowrap"
        >
          View All 11
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <div
        className={
          compactMobileMode
            ? 'grid grid-cols-3 gap-2'
            : `grid gap-3 ${compactComparison ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'}`
        }
      >
        {visibleCategories.map((cat) => {
          const Icon = getCategoryIcon(cat.name);
          const shortMobileName = cat.name.split(',')[0].split('&')[0].trim();
          return (
            <button
              key={cat.name}
              type="button"
              onClick={() => onNavigateScreen('categories')}
              className={`group flex flex-col items-center justify-center rounded-xl border border-neutral-200 bg-[#F9F9F9] text-center transition hover:border-[#C62832]/50 hover:bg-white dark:border-neutral-800 dark:bg-[#19191C] dark:hover:border-[#C62832]/60 ${
                compactMobileMode ? 'h-[76px] px-1.5 py-2' : 'p-3.5'
              }`}
            >
              <div
                className={`flex shrink-0 items-center justify-center rounded-lg bg-[#C62832]/10 text-[#C62832] transition group-hover:bg-[#C62832] group-hover:text-white ${
                  compactMobileMode ? 'mb-1.5 h-8 w-8' : 'mb-2 h-9 w-9'
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <span
                className={`font-semibold text-[#202020] dark:text-neutral-100 ${
                  compactMobileMode ? 'line-clamp-1 text-[11px] leading-tight' : 'line-clamp-2 text-xs'
                }`}
              >
                {compactMobileMode ? shortMobileName : cat.name}
              </span>
              {!compactMobileMode && (
                <span className="tabular-nums mt-0.5 text-[10px] text-neutral-500 dark:text-neutral-400">
                  {cat.count} items
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );

  return (
    <div className="relative bg-white text-[#202020] dark:bg-[#111113] dark:text-neutral-100">
      {/* 1. Header with Bikaner House Logo & Essential Navigation */}
      <StorefrontHeaderBar
        cart={cart}
        searchQuery={headerQuery}
        onSearchChange={setHeaderQuery}
        onNavigateScreen={onNavigateScreen}
        isMobileViewport={isMobileViewport || compactComparison}
        hideMobileSearch={isMobileLayout}
      />

      {/* 2, 3, 4, 5: Hero Section — Mobile places Main 3D Mascot FIRST -> Dialogue -> Main Heading -> Supporting Description */}
      <section
        data-testid="homepage-hero-section"
        className={`bg-gradient-to-br from-[#FDF6F0] via-[#FFF9F5] to-[#F3F3F3] dark:from-[#1B191B] dark:via-[#161518] dark:to-[#111113] ${
          isMobileLayout ? 'border-b border-neutral-200/80 px-3.5 pt-2.5 pb-4 dark:border-neutral-800' : 'px-4 py-7 sm:px-6 lg:py-9'
        }`}
      >
        <div
          className={`grid items-center ${
            isMobileLayout
              ? 'grid-cols-1 gap-2.5'
              : compactComparison
                ? 'grid-cols-1 gap-5'
                : 'gap-6 lg:grid-cols-12'
          }`}
        >
          {/* Main 3D Mascot + Dialogue (FIRST on Mobile directly below Header; Right Column on Desktop) */}
          <div
            data-testid="homepage-hero-mascot-block"
            className={
              isMobileLayout
                ? 'order-1 flex justify-center'
                : compactComparison
                  ? 'order-2 flex justify-center'
                  : 'order-2 flex justify-center lg:col-span-6 lg:justify-end'
            }
          >
            <MascotCartVisual
              cart={cart}
              reducedMotion={reducedMotion}
              compact={compactComparison}
              enableTalkingDialogue={!compactComparison}
              dialoguePosition={isMobileLayout ? 'bottom' : 'top'}
              dialogueContext="homepage"
              showWorkspaceProps
              showInteractiveControls={!compactComparison}
              onOpenChat={onOpenFloatingChat}
            />
          </div>

          {/* Main Homepage Heading + Supporting Description + CTAs (Directly below Mascot Dialogue on Mobile) */}
          <div
            data-testid="homepage-hero-copy-block"
            className={
              isMobileLayout
                ? 'order-2 space-y-2 text-center'
                : compactComparison
                  ? 'order-1 space-y-3.5'
                  : 'order-1 space-y-4 lg:col-span-6'
            }
          >
            {!isMobileLayout && (
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C62832]">
                Bikaner House · Agartala Departmental Store
              </p>
            )}
            <h1
              data-testid="homepage-main-heading"
              className={`font-display text-balance font-bold tracking-tight text-[#202020] dark:text-white ${
                isMobileLayout
                  ? 'text-[22px] leading-[1.18]'
                  : compactComparison
                    ? 'text-2xl leading-tight'
                    : 'text-3xl sm:text-4xl'
              }`}
            >
              Everything You Need,{' '}
              <span className="text-[#C62832]">All in One Place.</span>
            </h1>
            <p
              data-testid="homepage-supporting-description"
              className={`leading-relaxed text-neutral-600 dark:text-neutral-300 ${
                isMobileLayout ? 'mx-auto max-w-[330px] text-xs' : 'max-w-lg text-sm'
              }`}
            >
              Groceries, snacks, dairy, personal care, and household essentials—sourced straight
              from our Krishna Nagar, Agartala departmental store with Home Delivery and Store
              Pickup.
            </p>

            <div
              className={`flex flex-wrap items-center gap-2 pt-0.5 ${
                isMobileLayout ? 'justify-center' : 'gap-2.5 pt-1'
              }`}
            >
              <button
                type="button"
                onClick={() => onNavigateScreen('categories')}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#C62832] px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#A51E27] whitespace-nowrap"
              >
                <span>Shop Now</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateScreen('mascot')}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-[#202020] transition hover:border-[#C62832] hover:text-[#C62832] dark:border-neutral-700 dark:bg-[#1B1B1F] dark:text-white whitespace-nowrap"
              >
                <span>Mascot Expressions</span>
              </button>
            </div>

            <div
              className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-neutral-700 dark:text-neutral-300 ${
                isMobileLayout ? 'justify-center pt-0.5 text-[11px] font-medium' : 'gap-4 pt-2 text-xs font-medium'
              }`}
            >
              <span className="inline-flex items-center gap-1">
                <Truck className="h-3.5 w-3.5 shrink-0 text-[#C62832]" />
                Delivery ₹20 (&le;2 km)
              </span>
              <span aria-hidden="true" className="text-neutral-300 dark:text-neutral-700">
                ·
              </span>
              <span className="inline-flex items-center gap-1">
                <Store className="h-3.5 w-3.5 shrink-0 text-[#C62832]" />
                Free Store Pickup · 9 AM – 11 PM
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 6 (Mobile-First): Dedicated Search Bar directly after Supporting Description */}
      {isMobileLayout && (
        <section
          data-testid="homepage-mobile-search"
          className="border-b border-neutral-100 bg-white px-3.5 py-3 dark:border-neutral-800/80 dark:bg-[#111113]"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onNavigateScreen('search');
            }}
            className="flex items-center"
          >
            <input
              type="search"
              value={headerQuery}
              onChange={(e) => setHeaderQuery(e.target.value)}
              placeholder="Search 3,805 groceries, snacks & essentials..."
              aria-label="Search Bikaner House products"
              className="h-11 w-full rounded-l-xl border border-r-0 border-neutral-300 bg-neutral-50 px-3.5 text-xs text-[#202020] placeholder:text-neutral-400 focus:border-[#C62832] focus:bg-white focus:outline-none dark:border-neutral-700 dark:bg-[#1B1B1F] dark:text-white"
            />
            <button
              type="submit"
              aria-label="Search mobile store"
              className="flex h-11 min-w-[46px] items-center justify-center rounded-r-xl bg-[#C62832] px-3.5 text-white transition hover:bg-[#A51E27]"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>

          {mobileSearchSuggestions.length > 0 && (
            <div className="mt-2 divide-y divide-neutral-100 rounded-xl border border-neutral-200 bg-white px-3 dark:divide-neutral-800 dark:border-neutral-800 dark:bg-[#18181B]">
              {mobileSearchSuggestions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigateScreen('search')}
                  className="flex min-h-[38px] w-full items-center justify-between gap-2 py-1.5 text-left text-xs"
                >
                  <span className="truncate font-medium text-[#202020] dark:text-neutral-100">
                    {item.name}
                  </span>
                  <span className="tabular-nums shrink-0 font-bold text-[#C62832]">
                    {formatINR(item.salePrice)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 7. Shopping Categories (Directly below Search Bar on Mobile; below Hero on Desktop) */}
      {renderCategorySection(isMobileLayout)}

      {/* 8. Featured Everyday Essentials (Exact 7 Products with Authentic Photographs) */}
      <section
        data-testid="homepage-featured-products"
        className={`border-y border-neutral-200 bg-[#F3F3F3]/70 dark:border-neutral-800 dark:bg-[#151518] ${
          isMobileLayout ? 'px-3.5 py-4' : 'px-4 py-7 sm:px-6'
        }`}
      >
        <div className={isMobileLayout ? 'mb-3 flex items-center justify-between gap-2' : 'mb-3.5 flex flex-wrap items-end justify-between gap-2'}>
          <div className="min-w-0">
            <h2 className={isMobileLayout ? 'text-[15px] font-bold text-[#202020] dark:text-white' : 'text-lg font-bold text-[#202020] dark:text-white'}>
              Featured Everyday Essentials
            </h2>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
              {isMobileLayout ? '7 popular daily-use store essentials' : '7 popular daily-use essentials with authentic packaging photos'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateScreen('search')}
            className="inline-flex min-h-[34px] shrink-0 items-center gap-1 text-xs font-semibold text-[#C62832] hover:underline whitespace-nowrap"
          >
            {isMobileLayout ? 'Search All' : 'Search All 3,805'}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div
          className={`grid ${
            isMobileLayout
              ? 'grid-cols-1 gap-2.5'
              : compactComparison
                ? 'grid-cols-1 gap-3'
                : 'grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4'
          }`}
        >
          {featuredItems.map(({ spec, product }) => (
            <FeaturedPhotoProductCard
              key={spec.productId}
              spec={spec}
              product={product}
              inCartQty={cartQtyMap.get(product.id) ?? 0}
              onAdd={(p, qty, rect) => onAdd(p, qty, rect)}
              onIncrement={onIncrement}
              onDecrement={onDecrement}
              onSelectProduct={onSelectProduct}
              compact={compactComparison}
              mobileLayout={isMobileLayout}
            />
          ))}
        </div>
      </section>

      {/* 9. More Everyday Essentials (Immediately Below Photo Products — Compact Clean Text-Only Listings) */}
      <section
        data-testid="homepage-more-essentials"
        className={`border-b border-neutral-200 bg-white dark:border-neutral-800 dark:bg-[#111113] ${
          isMobileLayout ? 'px-3.5 py-4' : 'px-4 py-7 sm:px-6'
        }`}
      >
        <div className={isMobileLayout ? 'mb-3 flex items-center justify-between gap-2' : 'mb-3.5 flex flex-wrap items-end justify-between gap-2'}>
          <div className="min-w-0">
            <h2 className={isMobileLayout ? 'text-[15px] font-bold text-[#202020] dark:text-white' : 'text-lg font-bold text-[#202020] dark:text-white'}>
              More Everyday Essentials
            </h2>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
              {isMobileLayout
                ? 'Text-only store catalogue · 3,805 real items'
                : 'Clean text-only listings from our full 3,805-item Bikaner House store catalogue · No placeholder photos'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateScreen('categories')}
            className="inline-flex min-h-[34px] shrink-0 items-center gap-1 text-xs font-semibold text-[#C62832] hover:underline whitespace-nowrap"
          >
            {isMobileLayout ? 'All Categories' : 'Browse All Categories'}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div
          className={`grid ${
            isMobileLayout
              ? 'grid-cols-1 gap-2'
              : compactComparison
                ? 'grid-cols-1 gap-3'
                : 'grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4'
          }`}
        >
          {moreEssentialsProducts
            .slice(0, compactComparison ? 4 : moreEssentialsCount)
            .map((product) => (
              <TextOnlyProductCard
                key={product.id}
                product={product}
                inCartQty={cartQtyMap.get(product.id) ?? 0}
                onAdd={(p, qty, rect) => onAdd(p, qty, rect)}
                onIncrement={onIncrement}
                onDecrement={onDecrement}
                onSelectProduct={onSelectProduct}
                compact={compactComparison}
                mobileListLayout={isMobileLayout}
              />
            ))}
        </div>

        {!compactComparison && moreEssentialsCount < Math.min(24, moreEssentialsProducts.length) && (
          <div className="mt-3.5 flex justify-center">
            <button
              type="button"
              onClick={() => setMoreEssentialsCount((c) => Math.min(24, c + 8))}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-[#202020] transition hover:border-[#C62832] hover:text-[#C62832] dark:border-neutral-700 dark:bg-[#1B1B1F] dark:text-white"
            >
              Load More Everyday Essentials
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </section>

      {/* 10. Other Shopping Sections: Why Shop With Bikaner House */}
      <section
        data-testid="homepage-why-shop"
        className={`bg-[#F9F9F9] dark:bg-[#161619] ${
          isMobileLayout ? 'px-3.5 py-4' : 'px-4 py-7 sm:px-6'
        }`}
      >
        <h2
          className={
            isMobileLayout
              ? 'mb-2.5 text-[15px] font-bold text-[#202020] dark:text-white'
              : 'mb-3.5 text-center text-base font-bold text-[#202020] dark:text-white'
          }
        >
          Why Shop With Bikaner House
        </h2>
        <div
          className={`grid ${
            isMobileLayout
              ? 'grid-cols-1 gap-2'
              : compactComparison
                ? 'grid-cols-1 gap-3'
                : 'gap-3 sm:grid-cols-3'
          }`}
        >
          <div
            className={`rounded-xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-[#1D1D21] ${
              isMobileLayout ? 'flex items-start gap-3 p-3' : 'p-3.5'
            }`}
          >
            <div className={isMobileLayout ? 'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#C62832]/10 text-[#C62832]' : 'mb-1.5'}>
              <ShieldCheck className="h-4 w-4 text-[#C62832]" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs font-bold text-[#202020] dark:text-white">
                Transparent Store Pricing
              </h3>
              <p className="mt-0.5 text-xs leading-snug text-neutral-600 dark:text-neutral-400">
                Clear MRP and verified store prices straight from our Agartala departmental store.
              </p>
            </div>
          </div>
          <div
            className={`rounded-xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-[#1D1D21] ${
              isMobileLayout ? 'flex items-start gap-3 p-3' : 'p-3.5'
            }`}
          >
            <div className={isMobileLayout ? 'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#C62832]/10 text-[#C62832]' : 'mb-1.5'}>
              <Truck className="h-4 w-4 text-[#C62832]" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs font-bold text-[#202020] dark:text-white">
                Delivery &amp; Store Pickup
              </h3>
              <p className="mt-0.5 text-xs leading-snug text-neutral-600 dark:text-neutral-400">
                Order online for doorstep delivery in Agartala or quick pickup from Krishna Nagar.
              </p>
            </div>
          </div>
          <div
            className={`rounded-xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-[#1D1D21] ${
              isMobileLayout ? 'flex items-start gap-3 p-3' : 'p-3.5'
            }`}
          >
            <div className={isMobileLayout ? 'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#C62832]/10 text-[#C62832]' : 'mb-1.5'}>
              <Clock className="h-4 w-4 text-[#C62832]" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs font-bold text-[#202020] dark:text-white">
                Open 7 Days · 9 AM – 11 PM
              </h3>
              <p className="mt-0.5 text-xs leading-snug text-neutral-600 dark:text-neutral-400">
                Reliable everyday hours Monday through Sunday for all daily household needs.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 11. Bikaner Rewards Information */}
      <section
        data-testid="homepage-rewards-section"
        className={isMobileLayout ? 'px-3.5 py-4' : 'px-4 py-7 sm:px-6'}
      >
        <div
          className={`flex flex-col items-start justify-between rounded-2xl bg-gradient-to-r from-[#FFF0F1] via-[#FDE6E8] to-[#FFF7F2] ring-1 ring-[#C62832]/15 dark:from-[#3A1217] dark:via-[#2A1216] dark:to-[#1C1416] dark:ring-[#C62832]/30 sm:flex-row sm:items-center ${
            isMobileLayout ? 'gap-3 p-3.5' : 'gap-4 p-4 sm:p-5'
          }`}
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#C62832] text-white shadow-sm">
              <Gift className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C62832] dark:text-[#FCA5A5]">
                Bikaner Rewards · {rewardsSummary.programmeStatus === 'ONGOING' ? 'Ongoing Programme' : 'Paused'}
              </p>
              <h2 className="text-[15px] font-bold leading-snug text-[#202020] dark:text-white sm:text-lg">
                Earn 1 Point per ₹50 on Orders Above ₹100
              </h2>
              <p className="mt-0.5 text-xs leading-snug text-neutral-600 dark:text-neutral-300">
                Available Balance:{' '}
                <strong className="tabular-nums text-[#C62832] dark:text-[#FCA5A5]">
                  {rewardsSummary.availablePoints} pts
                </strong>{' '}
                · Valid 3 months · Eligible products (excl. delivery).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateScreen('rewards')}
            className={`inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#C62832] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#A51E27] ${
              isMobileLayout ? 'w-full' : ''
            }`}
          >
            <span>View Rewards</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>

      {/* 12. Storefront Footer + Subtle Copyright */}
      <footer
        data-testid="storefront-footer"
        className={`border-t border-neutral-200 bg-white text-xs dark:border-neutral-800 dark:bg-[#0E0E10] ${
          isMobileLayout ? 'px-3.5 pt-4 pb-20' : 'px-4 py-6 sm:px-6'
        }`}
      >
        <div
          className={`grid ${
            isMobileLayout
              ? 'grid-cols-1 gap-4'
              : compactComparison
                ? 'grid-cols-1 gap-5'
                : 'gap-5 sm:grid-cols-2 lg:grid-cols-4'
          }`}
        >
          <div className="space-y-1.5">
            <div className="h-9 w-13 overflow-hidden rounded bg-white p-1 ring-1 ring-neutral-200">
              <img
                src={ASSETS.logo}
                alt="Bikaner House Logo"
                className="h-full w-full object-contain"
              />
            </div>
            <p className="font-semibold text-[#202020] dark:text-white">{BUSINESS_INFO.name}</p>
            <p className="text-neutral-500 dark:text-neutral-400">
              {BUSINESS_INFO.tagline} ({BUSINESS_INFO.storeDescription})
            </p>
          </div>

          <div className="space-y-1">
            <h4 className="font-bold text-[#202020] dark:text-white">Store Address</h4>
            <p className="flex items-start gap-1.5 text-neutral-600 dark:text-neutral-400">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C62832]" />
              <span>{BUSINESS_INFO.address}</span>
            </p>
            <p className="text-neutral-500 dark:text-neutral-400">{BUSINESS_INFO.hoursSummary}</p>
          </div>

          <div className="space-y-1">
            <h4 className="font-bold text-[#202020] dark:text-white">Contact &amp; Follow</h4>
            <p className="flex items-center gap-1.5 text-neutral-600 dark:text-neutral-400">
              <Phone className="h-3.5 w-3.5 text-[#C62832]" />
              <span>Phone / WhatsApp: {BUSINESS_INFO.phone}</span>
            </p>
            <p className="flex items-center gap-1.5 text-neutral-600 dark:text-neutral-400">
              <Mail className="h-3.5 w-3.5 text-[#C62832]" />
              <a
                href={`mailto:${BUSINESS_INFO.email}`}
                className="font-medium hover:text-[#C62832] hover:underline"
              >
                {BUSINESS_INFO.email}
              </a>
            </p>
            <p className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
              {BUSINESS_INFO.website}
            </p>
            <div className="flex items-center gap-3 pt-1">
              <a
                href={BUSINESS_INFO.instagram}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#C62832] hover:underline"
              >
                <Instagram className="h-3.5 w-3.5" />
                Instagram
              </a>
              <a
                href={BUSINESS_INFO.googleMapsUrl}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-neutral-600 hover:text-[#C62832] dark:text-neutral-300"
              >
                Google Maps
              </a>
            </div>
          </div>

          <div className="space-y-1.5">
            <h4 className="font-bold text-[#202020] dark:text-white">Customer Policies</h4>
            <ul className="space-y-1 text-neutral-500 dark:text-neutral-400">
              {['FAQ', 'Privacy Policy', 'Terms & Conditions', 'Refund Policy', 'Delivery & Pickup'].map(
                (label) => (
                  <li key={label}>
                    <button
                      type="button"
                      onClick={() => onNavigateScreen('contact')}
                      className="hover:text-[#C62832] hover:underline"
                    >
                      {label}
                    </button>
                  </li>
                )
              )}
            </ul>
          </div>
        </div>

        <div className="mt-5 flex flex-col items-center justify-between gap-2 border-t border-neutral-100 pt-3.5 text-center dark:border-neutral-800 sm:flex-row sm:text-left">
          <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
            {BUSINESS_INFO.name}, Krishna Nagar, Agartala ·{' '}
            <span className="font-mono">{BUSINESS_INFO.website}</span>
          </span>
          <span
            data-testid="storefront-copyright"
            className="text-[11px] text-neutral-500 dark:text-neutral-400"
          >
            © 2026 Moumita Debnath. All rights reserved.
          </span>
        </div>
      </footer>
    </div>
  );
}

export function SearchWireframe({
  products,
  cart,
  isMobileViewport,
  onAdd,
  onIncrement,
  onDecrement,
  onNavigateScreen,
  onSelectProduct,
}: WireframeSharedProps) {
  const [query, setQuery] = useState('Maggi');
  const [category, setCategory] = useState('ALL');
  const [sortBy, setSortBy] = useState<ProductSortOption>('relevance');

  const results = useMemo(
    () =>
      filterAndSortProducts(products, {
        query,
        category,
        sortBy,
      }),
    [products, query, category, sortBy]
  );

  const suggestions = useMemo(() => {
    if (!query.trim()) return [];
    return results.slice(0, 5);
  }, [query, results]);

  const cartQtyMap = useMemo(
    () => new Map(cart.map((c) => [c.product.id, c.quantity])),
    [cart]
  );

  const quickQueries = ['Maggi', 'Amul', 'Bikaji', 'Britannia', 'Ariel', 'Cadbury', 'NoMatchXYZ'];

  return (
    <div className="bg-white text-[#202020] dark:bg-[#111113] dark:text-neutral-100">
      <StorefrontHeaderBar
        cart={cart}
        searchQuery={query}
        onSearchChange={setQuery}
        onNavigateScreen={onNavigateScreen}
        isMobileViewport={isMobileViewport}
      />

      <div className="space-y-5 p-4 sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C62832]">
              Wireframe · Instant Live Search Over 3,805 PDF Products
            </p>
            <h2 className="text-xl font-bold text-[#202020] dark:text-white">
              Search Results &amp; Autocomplete Blueprint
            </h2>
          </div>
          <span className="tabular-nums text-xs font-semibold text-neutral-600 dark:text-neutral-300">
            {results.length.toLocaleString('en-IN')} matching product(s)
          </span>
        </div>

        {/* Search Input + Filters */}
        <div className="space-y-3 rounded-xl border border-neutral-200 bg-[#F9F9F9] p-4 dark:border-neutral-800 dark:bg-[#17171A]">
          <div className={`grid gap-3 ${isMobileViewport ? 'grid-cols-1' : 'md:grid-cols-12'}`}>
            <div className={isMobileViewport ? 'relative' : 'relative md:col-span-6'}>
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type any product name, brand, or pack size..."
                aria-label="Live search storefront wireframe"
                className="w-full rounded-lg border border-neutral-300 bg-white py-2 pr-8 pl-9 text-sm text-[#202020] focus:border-[#C62832] focus:outline-none dark:border-neutral-700 dark:bg-[#111113] dark:text-white"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear search query"
                  onClick={() => setQuery('')}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-neutral-400 hover:text-[#202020] dark:hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className={isMobileViewport ? '' : 'md:col-span-3'}>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                aria-label="Search category filter"
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-[#202020] focus:border-[#C62832] focus:outline-none dark:border-neutral-700 dark:bg-[#111113] dark:text-white"
              >
                <option value="ALL">All Categories</option>
                {auditSummary.categories
                  .filter((c) => c.name !== 'Flagged / Unidentified')
                  .map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </div>

            <div className={isMobileViewport ? '' : 'md:col-span-3'}>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as ProductSortOption)}
                aria-label="Search sort option"
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-[#202020] focus:border-[#C62832] focus:outline-none dark:border-neutral-700 dark:bg-[#111113] dark:text-white"
              >
                <option value="relevance">Relevance</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="name-asc">Name: A to Z</option>
              </select>
            </div>
          </div>

          {/* Quick test chips */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-neutral-500 dark:text-neutral-400">Try instant query:</span>
            {quickQueries.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => setQuery(sample)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                  query === sample
                    ? 'border-[#C62832] bg-[#C62832] text-white'
                    : 'border-neutral-200 bg-white text-neutral-700 hover:border-[#C62832] dark:border-neutral-700 dark:bg-[#111113] dark:text-neutral-300'
                }`}
              >
                {sample}
              </button>
            ))}
          </div>

          {/* Instant Autocomplete Suggestions Preview */}
          {suggestions.length > 0 && (
            <div className="rounded-lg border border-neutral-200 bg-white p-2.5 dark:border-neutral-800 dark:bg-[#111113]">
              <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                Live Autocomplete Suggestions ({suggestions.length} of {results.length})
              </div>
              <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {suggestions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setQuery(item.name)}
                    className="flex w-full items-center justify-between py-1.5 text-left text-xs hover:text-[#C62832]"
                  >
                    <span className="truncate font-medium">{item.name}</span>
                    <span className="tabular-nums ml-3 shrink-0 font-semibold">
                      {formatINR(item.salePrice)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Results Grid or No-Results State */}
        {results.length === 0 ? (
          <div className="rounded-xl border border-neutral-200 bg-[#F9F9F9] p-8 text-center dark:border-neutral-800 dark:bg-[#17171A]">
            <Search className="mx-auto mb-2.5 h-7 w-7 text-neutral-400" />
            <h3 className="text-sm font-bold text-[#202020] dark:text-white">
              No products found for &ldquo;{query}&rdquo;
            </h3>
            <p className="mx-auto mt-1 max-w-md text-xs text-neutral-500 dark:text-neutral-400">
              Try checking the spelling, searching by brand or weight, or ask the Bikaner House
              shopping assistant if we stock it in-store.
            </p>
            <button
              type="button"
              onClick={() => setQuery('')}
              className="mt-4 rounded-lg bg-[#C62832] px-4 py-2 text-xs font-semibold text-white"
            >
              Clear Search
            </button>
          </div>
        ) : (
          <div
            className={`grid ${
              isMobileViewport ? 'grid-cols-1 gap-2' : 'gap-3.5 sm:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {results.slice(0, 12).map((product) => (
              <TextOnlyProductCard
                key={product.id}
                product={product}
                inCartQty={cartQtyMap.get(product.id) ?? 0}
                mobileListLayout={isMobileViewport}
                onAdd={(p, qty, rect) => onAdd(p, qty, rect)}
                onIncrement={onIncrement}
                onDecrement={onDecrement}
                onSelectProduct={onSelectProduct}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function CategoriesTextOnlyWireframe({
  products,
  cart,
  isMobileViewport,
  onAdd,
  onIncrement,
  onDecrement,
  onNavigateScreen,
  onSelectProduct,
}: WireframeSharedProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('Dairy & Frozen');
  const [sortBy, setSortBy] = useState<ProductSortOption>('name-asc');
  const [cleanOnly, setCleanOnly] = useState(true);
  const [headerQuery, setHeaderQuery] = useState('');

  const filtered = useMemo(
    () =>
      filterAndSortProducts(products, {
        category: selectedCategory,
        flag: cleanOnly ? 'CLEAN_ONLY' : 'ALL',
        sortBy,
      }),
    [products, selectedCategory, cleanOnly, sortBy]
  );

  const cartQtyMap = useMemo(
    () => new Map(cart.map((c) => [c.product.id, c.quantity])),
    [cart]
  );

  const categories = auditSummary.categories.filter((c) => c.name !== 'Flagged / Unidentified');

  return (
    <div className="bg-white text-[#202020] dark:bg-[#111113] dark:text-neutral-100">
      <StorefrontHeaderBar
        cart={cart}
        searchQuery={headerQuery}
        onSearchChange={setHeaderQuery}
        onNavigateScreen={onNavigateScreen}
        isMobileViewport={isMobileViewport}
      />

      <div className="space-y-5 p-4 sm:p-6">
        <div className="flex flex-col justify-between gap-3 border-b border-neutral-200 pb-4 dark:border-neutral-800 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C62832]">
              Strict Text-Only Catalogue Listing · Zero Product Photos
            </p>
            <h2 className="text-xl font-bold text-[#202020] dark:text-white">
              {selectedCategory}
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Showing {Math.min(18, filtered.length)} of {filtered.length.toLocaleString('en-IN')}{' '}
              products · Name, Pack Size, MRP, Sale Price, Valid Discount, Quantity, Add to Cart
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-neutral-700 dark:text-neutral-300">
              <input
                type="checkbox"
                checked={cleanOnly}
                onChange={(e) => setCleanOnly(e.target.checked)}
                className="accent-[#C62832]"
              />
              Hide flagged PDF rows
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as ProductSortOption)}
              aria-label="Sort category items"
              className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs dark:border-neutral-700 dark:bg-[#17171A] dark:text-white"
            >
              <option value="name-asc">Name A–Z</option>
              <option value="price-asc">Price Low–High</option>
              <option value="price-desc">Price High–Low</option>
              <option value="discount-desc">Highest Valid Discount</option>
            </select>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {categories.map((cat) => (
            <button
              key={cat.name}
              type="button"
              onClick={() => setSelectedCategory(cat.name)}
              className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                selectedCategory === cat.name
                  ? 'border-[#C62832] bg-[#C62832] text-white'
                  : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-[#C62832] dark:border-neutral-800 dark:bg-[#19191C] dark:text-neutral-300'
              }`}
            >
              {cat.name} ({cat.count})
            </button>
          ))}
        </div>

        {/* Text-Only Product Grid */}
        <div
          className={`grid ${
            isMobileViewport ? 'grid-cols-1 gap-2' : 'gap-3.5 sm:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {filtered.slice(0, 18).map((product) => (
            <TextOnlyProductCard
              key={product.id}
              product={product}
              inCartQty={cartQtyMap.get(product.id) ?? 0}
              mobileListLayout={isMobileViewport}
              onAdd={(p, qty, rect) => onAdd(p, qty, rect)}
              onIncrement={onIncrement}
              onDecrement={onDecrement}
              onSelectProduct={onSelectProduct}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export function MascotCartStoryboardWireframe({
  products,
  cart,
  reducedMotion,
  isMobileViewport,
  onAdd,
  onClearCart,
  onToggleReducedMotion,
}: WireframeSharedProps) {
  const [previewExpression, setPreviewExpression] = useState<MascotExpression | null>(null);
  const [previewActivity, setPreviewActivity] = useState<MascotActivityClip | undefined>(undefined);

  const sampleItems = useMemo(() => {
    const map = new Map(products.map((p) => [p.id, p]));
    return STORYBOARD_SAMPLE_PRODUCT_IDS.map((id) => map.get(id)).filter(
      (p): p is PdfProduct => Boolean(p)
    );
  }, [products]);

  const summary = getCartSummary(cart);
  const currentRoamingTask = getSmallRoamingMascotTask(getKolkataClock().hour);

  const routineActivityButtons: Array<{ id: MascotActivityClip | undefined; label: string }> = [
    { id: undefined, label: 'Live IST Hour' },
    { id: 'wake-stretch', label: '6 AM Stretch' },
    { id: 'organize-shelves', label: '8 AM Organise' },
    { id: 'desk-laptop', label: '9 AM Laptop Stock' },
    { id: 'desk-images', label: '11 AM Photo Tidy' },
    { id: 'eat-snack', label: '12 PM Snack Break' },
    { id: 'drink-tea', label: '4 PM Evening Tea' },
    { id: 'pack-order', label: '5 PM Pack Order' },
    { id: 'clean-desk', label: '9 PM Clean Desk' },
    { id: 'sleep', label: '11 PM Sleep Zzz' },
  ];

  return (
    <div className="space-y-6 bg-white p-4 text-[#202020] dark:bg-[#111113] dark:text-neutral-100 sm:p-6">
      <div className="flex flex-col justify-between gap-3 border-b border-neutral-200 pb-4 dark:border-neutral-800 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C62832]">
            Genuine Rigged Three.js 3D Character · 9 Expressions, Independent Roaming Tasks &amp; .GLB Export
          </p>
          <h2 className="text-xl font-bold text-[#202020] dark:text-white">
            3D Shopping-Bag Mascot Rig, 9 Facial Expressions &amp; .GLB Export
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Recreated directly from the official Bikaner House mascot with cream kraft paper,
            movable pupils, natural blinking, 9 distinct facial expressions, and separate hourly
            storytelling routines for the Hero and Small Roaming mascots.
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-xs font-semibold dark:border-neutral-700 dark:bg-[#1A1A1D]">
          <input
            type="checkbox"
            checked={reducedMotion}
            onChange={onToggleReducedMotion}
            className="accent-[#C62832]"
          />
          Reduced Motion Mode
        </label>
      </div>

      {/* Live Interactive 3D Sandbox */}
      <div
        className={`grid items-center gap-6 rounded-2xl border border-neutral-200 bg-[#F9F9F9] p-5 dark:border-neutral-800 dark:bg-[#17171A] ${
          isMobileViewport ? 'grid-cols-1' : 'lg:grid-cols-12'
        }`}
      >
        <div className={isMobileViewport ? 'flex justify-center' : 'flex justify-center lg:col-span-5'}>
          <MascotCartVisual
            cart={cart}
            reducedMotion={reducedMotion}
            forcedExpression={previewExpression}
            forcedActivityClip={previewActivity}
            enableTalkingDialogue
            dialogueContext="browsing"
            showWorkspaceProps
            showGlbExport
            showInteractiveControls
          />
        </div>

        <div className={isMobileViewport ? 'space-y-4' : 'space-y-4 lg:col-span-7'}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#202020] dark:text-white">
              Preview All 9 Facial Expressions &amp; Hourly Employee Activities
            </h3>
            <span className="tabular-nums text-xs font-semibold text-[#C62832]">
              Stage: {summary.mascotStage.toUpperCase()} ({summary.totalItems} items ·{' '}
              {formatINR(summary.subtotal)})
            </span>
          </div>
          <p className="text-xs text-neutral-600 dark:text-neutral-400">
            Test any of the 9 facial expressions (including Sad/Pout, Surprised, Sleepy yawn,
            Thinking, Working, and Proud) or hourly employee clips (ambient storytelling only—never
            mutates live store data). Small Roaming Mascot independent task right now:{' '}
            <strong className="text-[#202020] dark:text-white">{currentRoamingTask.title}</strong>.
          </p>

          {/* 9 Facial Expressions Selector */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">
              9 Dynamic Facial Expressions (Never Stuck Smiling)
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                data-testid="expr-btn-auto"
                onClick={() => setPreviewExpression(null)}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
                  previewExpression === null
                    ? 'border-[#202020] bg-[#202020] text-white dark:border-white dark:bg-white dark:text-[#202020]'
                    : 'border-neutral-200 bg-white text-neutral-700 hover:border-[#C62832] dark:border-neutral-700 dark:bg-[#111113] dark:text-neutral-300'
                }`}
              >
                Auto (Ambient + Cart)
              </button>
              {ALL_MASCOT_EXPRESSIONS.map((expr) => (
                <button
                  key={expr.id}
                  type="button"
                  data-testid={`expr-btn-${expr.id}`}
                  onClick={() => {
                    setPreviewActivity(undefined);
                    setPreviewExpression(expr.id);
                  }}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
                    previewExpression === expr.id
                      ? 'border-[#C62832] bg-[#C62832] text-white'
                      : 'border-neutral-200 bg-white text-neutral-700 hover:border-[#C62832] dark:border-neutral-700 dark:bg-[#111113] dark:text-neutral-300'
                  }`}
                >
                  {expr.label}
                </button>
              ))}
            </div>
          </div>

          {/* 3D Hourly Employee Activity Preview Selector */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">
              Hourly 3D Employee Activities (Asia/Kolkata Schedule)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {routineActivityButtons.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  data-testid={`routine-btn-${opt.id ?? 'live'}`}
                  onClick={() => {
                    setPreviewExpression(null);
                    setPreviewActivity(opt.id);
                  }}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
                    previewExpression === null && previewActivity === opt.id
                      ? 'border-[#C62832] bg-[#C62832] text-white'
                      : 'border-neutral-200 bg-white text-neutral-700 hover:border-[#C62832] dark:border-neutral-700 dark:bg-[#111113] dark:text-neutral-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {sampleItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={(e) => onAdd(item, 1, e.currentTarget.getBoundingClientRect())}
                className="flex items-center justify-between rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-left text-xs transition hover:border-[#C62832] dark:border-neutral-700 dark:bg-[#111113]"
              >
                <div className="min-w-0 pr-2">
                  <div className="truncate font-semibold text-[#202020] dark:text-white">
                    {item.name}
                  </div>
                  <div className="tabular-nums text-[11px] text-neutral-500">
                    {formatINR(item.salePrice)}
                  </div>
                </div>
                <span className="shrink-0 rounded bg-[#C62832] px-2 py-1 text-[10px] font-bold text-white">
                  + Add
                </span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              disabled={cart.length === 0}
              onClick={onClearCart}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#202020] transition hover:border-[#C62832] hover:text-[#C62832] disabled:cursor-not-allowed disabled:opacity-40 dark:border-neutral-700 dark:bg-[#111113] dark:text-neutral-200"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Empty 3D Bag (Reset to 0 Items)
            </button>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Same rigged 3D model synced across Hero &amp; Free-Roaming Mascot
            </span>
          </div>
        </div>
      </div>

      {/* Full 24-Hour Asia/Kolkata Employee Schedule Reference */}
      <div className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#202020] dark:text-white">
              24-Hour Bikaner House Mascot Routine (Asia/Kolkata Timezone)
            </h3>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
              Visual character animations that automatically transition every hour without interrupting ongoing clips
            </p>
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {DAILY_MASCOT_SCHEDULE.filter((t) => t.hour >= 6 && t.hour <= 23).map((slot) => (
            <button
              key={slot.hour}
              type="button"
              onClick={() => {
                setPreviewExpression(null);
                setPreviewActivity(slot.clip);
              }}
              className={`rounded-lg border p-2.5 text-left text-[11px] transition ${
                previewActivity === slot.clip
                  ? 'border-[#C62832] bg-[#C62832]/5 dark:bg-[#C62832]/15'
                  : 'border-neutral-200 bg-neutral-50 hover:border-[#C62832]/60 dark:border-neutral-800 dark:bg-[#17171A]'
              }`}
            >
              <div className="font-bold text-[#C62832]">{slot.hourLabel} IST</div>
              <div className="font-semibold text-[#202020] dark:text-white">{slot.title}</div>
              <div className="mt-0.5 line-clamp-1 text-[10px] text-neutral-500 dark:text-neutral-400">
                {slot.activityNote}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Side-by-Side 3D Empty vs. Filled Reference States */}
      <div className={`grid gap-4 ${isMobileViewport ? 'grid-cols-1' : 'md:grid-cols-2'}`}>
        <div className="flex flex-col items-center rounded-xl border border-neutral-200 p-4 text-center dark:border-neutral-800">
          <span className="mb-2 text-xs font-bold uppercase tracking-wider text-neutral-500">
            State 1 · Empty 3D Bag (0 Items)
          </span>
          <MascotCartVisual
            cart={[]}
            forceState="empty"
            reducedMotion={reducedMotion}
            compact
            showInteractiveControls={false}
          />
          <p className="mt-2 text-xs text-neutral-600 dark:text-neutral-400">
            Hollow interior kraft bag with zero random items—waving warmly for your first pick.
          </p>
        </div>

        <div className="flex flex-col items-center rounded-xl border border-neutral-200 p-4 text-center dark:border-neutral-800">
          <span className="mb-2 text-xs font-bold uppercase tracking-wider text-[#C62832]">
            State 2 · Filled 3D Bag (3 Real Items Inside)
          </span>
          <MascotCartVisual
            cart={cart}
            forceState="filled"
            forcedSampleItems={[
              'Amul Butter 500gm ×1',
              'Maggi 6 Pack 420 gm ×2',
              'Bikaji Bhujia 200 gm ×1',
            ]}
            reducedMotion={reducedMotion}
            compact
            showInteractiveControls={false}
          />
          <p className="mt-2 text-xs text-neutral-600 dark:text-neutral-400">
            3D grocery packs appear cleanly inside the recessed bag opening behind the strap handles.
          </p>
        </div>
      </div>
    </div>
  );
}
