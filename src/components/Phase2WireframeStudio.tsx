import { useEffect, useState } from 'react';
import {
  Columns2,
  Monitor,
  Moon,
  Smartphone,
  Sun,
  SunMoon,
} from 'lucide-react';
import type { CartItem, PdfProduct, ThemeMode } from '../utils/auditLogic';
import type { DeliveryPricingConfig, RewardTransaction } from '../utils/rewardsDeliveryLogic';
import {
  AccountTrackingWireframe,
  AdminDashboardWireframe,
  CartWireframe,
  ChatbotWireframe,
  CheckoutWireframe,
  ContactPoliciesWireframe,
  RewardsWireframe,
} from './wireframes/CheckoutAccountAdminWireframes';
import {
  CategoriesTextOnlyWireframe,
  HomepageWireframe,
  MascotCartStoryboardWireframe,
  SearchWireframe,
  type PlaceOrderInput,
  type RewardsAdminConfig,
  type StoreOrderRecord,
  type WireframeScreenId,
} from './wireframes/StorefrontWireframes';

interface Phase2WireframeStudioProps {
  products: readonly PdfProduct[];
  cart: readonly CartItem[];
  themeMode: ThemeMode;
  activeScreen: WireframeScreenId;
  reducedMotion: boolean;
  deliveryConfig: DeliveryPricingConfig;
  rewardsConfig: RewardsAdminConfig;
  rewardsLedger: readonly RewardTransaction[];
  storeOrders: readonly StoreOrderRecord[];
  onActiveScreenChange: (screen: WireframeScreenId) => void;
  onToggleReducedMotion: () => void;
  onThemeModeChange: (mode: ThemeMode) => void;
  onAdd: (product: PdfProduct, qty?: number, sourceRect?: DOMRect) => void;
  onIncrement: (productId: number) => void;
  onDecrement: (productId: number) => void;
  onRemove: (productId: number) => void;
  onClearCart: () => void;
  onUpdateDeliveryConfig: (next: DeliveryPricingConfig) => void;
  onUpdateRewardsConfig: (next: RewardsAdminConfig) => void;
  onPlaceOrder: (input: PlaceOrderInput) => {
    orderId: string;
    creditedPoints: number;
    rewardNote: string;
  };
  onUpdateOrderStatus: (orderId: string, status: StoreOrderRecord['status']) => void;
  onSelectProduct: (rect: DOMRect) => void;
  onOpenFloatingChat: () => void;
  onOrderConfirmCelebrate: () => void;
}

const SCREENS: Array<{ id: WireframeScreenId; label: string; group: string }> = [
  { id: 'homepage', label: '1. Homepage', group: 'Storefront' },
  { id: 'search', label: '2. Header & Live Search', group: 'Storefront' },
  { id: 'categories', label: '3. Categories (Text-Only)', group: 'Storefront' },
  { id: 'mascot', label: '4. 3D Mascot & .GLB', group: 'Storefront' },
  { id: 'cart', label: '5. Shopping Cart', group: 'Checkout' },
  { id: 'checkout', label: '6. Delivery & Checkout', group: 'Checkout' },
  { id: 'account', label: '7. Account & Pickup Status', group: 'Account' },
  { id: 'rewards', label: '8. Bikaner Rewards', group: 'Account' },
  { id: 'chatbot', label: '9. AI Mascot Chatbot', group: 'Support' },
  { id: 'contact', label: '10. Contact & Support', group: 'Support' },
  { id: 'admin', label: '11. Admin Dashboard', group: 'Admin' },
];

export function Phase2WireframeStudio({
  products,
  cart,
  themeMode,
  activeScreen,
  reducedMotion,
  deliveryConfig,
  rewardsConfig,
  rewardsLedger,
  storeOrders,
  onActiveScreenChange,
  onToggleReducedMotion,
  onThemeModeChange,
  onAdd,
  onIncrement,
  onDecrement,
  onRemove,
  onClearCart,
  onUpdateDeliveryConfig,
  onUpdateRewardsConfig,
  onPlaceOrder,
  onUpdateOrderStatus,
  onSelectProduct,
  onOpenFloatingChat,
  onOrderConfirmCelebrate,
}: Phase2WireframeStudioProps) {
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [compareLightDark, setCompareLightDark] = useState(false);
  const [isRealMobileScreen, setIsRealMobileScreen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    setIsRealMobileScreen(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setIsRealMobileScreen(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const setActiveScreen = onActiveScreenChange;
  const effectiveMobile = viewport === 'mobile' || isRealMobileScreen;

  const sharedProps = {
    products,
    cart,
    reducedMotion,
    isMobileViewport: effectiveMobile,
    deliveryConfig,
    rewardsConfig,
    rewardsLedger,
    storeOrders,
    onAdd,
    onIncrement,
    onDecrement,
    onRemove,
    onClearCart,
    onNavigateScreen: (screen: WireframeScreenId) => {
      setCompareLightDark(false);
      setActiveScreen(screen);
    },
    onToggleReducedMotion,
    onUpdateDeliveryConfig,
    onUpdateRewardsConfig,
    onPlaceOrder,
    onUpdateOrderStatus,
    onSelectProduct,
    onOpenFloatingChat,
    onOrderConfirmCelebrate,
  };

  const renderActiveScreen = () => {
    switch (activeScreen) {
      case 'homepage':
        return <HomepageWireframe {...sharedProps} />;
      case 'search':
        return <SearchWireframe {...sharedProps} />;
      case 'categories':
        return <CategoriesTextOnlyWireframe {...sharedProps} />;
      case 'mascot':
        return <MascotCartStoryboardWireframe {...sharedProps} />;
      case 'cart':
        return <CartWireframe {...sharedProps} />;
      case 'checkout':
        return <CheckoutWireframe {...sharedProps} />;
      case 'account':
        return <AccountTrackingWireframe {...sharedProps} />;
      case 'rewards':
        return <RewardsWireframe {...sharedProps} />;
      case 'chatbot':
        return <ChatbotWireframe {...sharedProps} />;
      case 'contact':
        return <ContactPoliciesWireframe {...sharedProps} />;
      case 'admin':
        return <AdminDashboardWireframe {...sharedProps} />;
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-1.5 px-0 py-1 sm:space-y-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Phase 2 Studio Header (Compact on phones so shoppers reach the store immediately) */}
      <section className="hidden flex-col justify-between gap-4 border-b border-neutral-200 pb-6 dark:border-neutral-800 md:flex lg:flex-row lg:items-end">
        <div className="max-w-3xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C62832]">
            Phase 2 Deliverable · Interactive Light, Dark &amp; System Wireframe Studio
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-[#202020] dark:text-white">
            Desktop &amp; Mobile Website Wireframes (All 11 Core Screens)
          </h1>
          <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
            Switch between <strong>Light</strong>, <strong>Dark</strong>, and{' '}
            <strong>System</strong> themes, toggle <strong>Desktop vs. Mobile (390px)</strong>, or
            compare Light &amp; Dark side by side. Every storefront card uses real data from your
            3,805-row PDF and live-syncs with the official Bikaner House shopping-bag mascot.
          </p>
        </div>

        {/* Viewport & Compare Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Viewport Switcher */}
          <div className="inline-flex rounded-lg border border-neutral-200 bg-white p-1 dark:border-neutral-800 dark:bg-[#161618]">
            <button
              type="button"
              onClick={() => {
                setCompareLightDark(false);
                setViewport('desktop');
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                viewport === 'desktop' && !compareLightDark
                  ? 'bg-[#C62832] text-white'
                  : 'text-neutral-600 hover:text-[#202020] dark:text-neutral-300 dark:hover:text-white'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              Desktop
            </button>
            <button
              type="button"
              onClick={() => {
                setCompareLightDark(false);
                setViewport('mobile');
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                viewport === 'mobile' && !compareLightDark
                  ? 'bg-[#C62832] text-white'
                  : 'text-neutral-600 hover:text-[#202020] dark:text-neutral-300 dark:hover:text-white'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              Mobile (390px)
            </button>
          </div>

          {/* Side-by-Side Light vs Dark Compare Toggle */}
          <button
            type="button"
            onClick={() => {
              setActiveScreen('homepage');
              setCompareLightDark((v) => !v);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
              compareLightDark
                ? 'border-[#C62832] bg-[#C62832] text-white'
                : 'border-neutral-200 bg-white text-[#202020] hover:border-[#C62832] dark:border-neutral-800 dark:bg-[#161618] dark:text-white'
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" />
            Compare Light &amp; Dark
          </button>

          {/* Theme Switcher Shortcut */}
          <div className="inline-flex rounded-lg border border-neutral-200 bg-white p-1 dark:border-neutral-800 dark:bg-[#161618]">
            {(
              [
                ['light', 'Light', Sun],
                ['dark', 'Dark', Moon],
                ['system', 'System', SunMoon],
              ] as const
            ).map(([mode, label, Icon]) => (
              <button
                key={mode}
                type="button"
                onClick={() => onThemeModeChange(mode)}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold transition ${
                  themeMode === mode
                    ? 'bg-[#202020] text-white dark:bg-white dark:text-[#202020]'
                    : 'text-neutral-600 hover:text-[#202020] dark:text-neutral-400 dark:hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Screen Selector Strip */}
      <nav
        aria-label="Wireframe screens"
        className="flex gap-1.5 overflow-x-auto px-3 pb-0 sm:gap-2 sm:px-0 sm:pb-1"
      >
        {SCREENS.map((screen) => {
          const isActive = !compareLightDark && activeScreen === screen.id;
          return (
            <button
              key={screen.id}
              type="button"
              onClick={() => {
                setCompareLightDark(false);
                setActiveScreen(screen.id);
              }}
              className={`shrink-0 rounded-md border px-2 py-1 text-[11px] font-semibold transition sm:rounded-lg sm:px-3 sm:py-2 sm:text-xs ${
                isActive
                  ? 'border-[#C62832] bg-[#C62832] text-white shadow-xs'
                  : 'border-neutral-200 bg-white text-neutral-700 hover:border-[#C62832]/60 dark:border-neutral-800 dark:bg-[#161618] dark:text-neutral-300'
              }`}
            >
              {screen.label}
            </button>
          );
        })}
      </nav>

      {/* Wireframe Canvas */}
      {compareLightDark ? (
        <section className="space-y-3">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span>
              Side-by-Side Homepage Theme Comparison · Synchronized live cart across both panels
            </span>
            <button
              type="button"
              onClick={() => setCompareLightDark(false)}
              className="font-semibold text-[#C62832] hover:underline"
            >
              Exit Split View
            </button>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Forced Light Panel */}
            <div className="force-light overflow-hidden rounded-2xl border border-neutral-300 bg-white shadow-md">
              <div className="bg-[#C62832] py-1.5 text-center text-[11px] font-bold uppercase tracking-widest text-white">
                Light Theme Wireframe
              </div>
              <div>
                <HomepageWireframe {...sharedProps} compactComparison />
              </div>
            </div>

            {/* Forced Dark Panel */}
            <div className="dark overflow-hidden rounded-2xl border border-neutral-700 bg-[#111113] shadow-md">
              <div className="bg-[#C62832] py-1.5 text-center text-[11px] font-bold uppercase tracking-widest text-white">
                Dark Theme Wireframe
              </div>
              <div>
                <HomepageWireframe {...sharedProps} compactComparison />
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="flex justify-center">
          <div
            data-testid="wireframe-canvas"
            data-viewport={effectiveMobile ? 'mobile' : 'desktop'}
            className={`w-full overflow-hidden border-y border-neutral-200 shadow-sm transition-all dark:border-neutral-800 sm:rounded-2xl sm:border sm:border-neutral-300 sm:shadow-lg dark:sm:border-neutral-700 ${
              viewport === 'mobile' && !isRealMobileScreen ? 'max-w-[390px]' : 'max-w-full'
            }`}
          >
            {/* Browser/Device Chrome Header (Desktop studio preview only) */}
            <div className="hidden flex-wrap items-center justify-between gap-2 border-b border-neutral-200 bg-[#F3F3F3] px-3.5 py-2 text-[11px] text-neutral-500 dark:border-neutral-800 dark:bg-[#1B1B1F] dark:text-neutral-400 sm:flex">
              <span className="truncate font-mono">
                https://bikanerhouse.com/{activeScreen === 'homepage' ? '' : activeScreen}
              </span>
              <span className="shrink-0 font-semibold uppercase tracking-wider">
                {effectiveMobile ? 'Mobile 390px' : 'Desktop'} · {themeMode}
              </span>
            </div>

            {renderActiveScreen()}
          </div>
        </section>
      )}
    </div>
  );
}
