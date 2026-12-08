import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Calculator,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  FileText,
  Gift,
  Instagram,
  Loader2,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Minus,
  Package,
  Phone,
  Plus,
  Send,
  Settings,
  Shield,
  Store,
  Trash2,
  Truck,
  User,
} from 'lucide-react';
import auditSummary from '../../data/auditSummary.json';
import { ASSETS, BUSINESS_INFO } from '../../data/businessConfig';
import {
  calculateValidDiscount,
  filterAndSortProducts,
  formatINR,
  getCartSummary,
  type PdfProduct,
} from '../../utils/auditLogic';
import {
  DELIVERY_PLACEHOLDERS,
  calculateDeliveryQuote,
  calculateEarnedRewardPoints,
  computeRewardsSummary,
} from '../../utils/rewardsDeliveryLogic';
import { MascotCartVisual } from '../MascotCartVisual';
import {
  StorefrontHeaderBar,
  type StoreOrderRecord,
  type WireframeSharedProps,
} from './StorefrontWireframes';

export function CartWireframe({
  products,
  cart,
  reducedMotion,
  isMobileViewport,
  rewardsConfig,
  onAdd,
  onIncrement,
  onDecrement,
  onRemove,
  onClearCart,
  onNavigateScreen,
}: WireframeSharedProps) {
  const [headerQuery, setHeaderQuery] = useState('');
  const summary = getCartSummary(cart);
  const estimatedPoints = rewardsConfig.programmeActive
    ? calculateEarnedRewardPoints(summary.subtotal)
    : 0;

  const quickFillSample = (sourceRect?: DOMRect) => {
    const sampleIds = [46, 2003, 225];
    for (const id of sampleIds) {
      const found = products.find((p) => p.id === id);
      if (found) onAdd(found, 1, sourceRect);
    }
  };

  return (
    <div className="bg-white text-[#202020] dark:bg-[#111113] dark:text-neutral-100">
      <StorefrontHeaderBar
        cart={cart}
        searchQuery={headerQuery}
        onSearchChange={setHeaderQuery}
        onNavigateScreen={onNavigateScreen}
        isMobileViewport={isMobileViewport}
      />

      <div className="p-4 sm:p-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-2 border-b border-neutral-200 pb-4 dark:border-neutral-800">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C62832]">
              Synchronized Shopping Cart · Live 3D Mascot &amp; Rewards Preview
            </p>
            <h2 className="text-xl font-bold text-[#202020] dark:text-white">
              Your Shopping Bag ({summary.totalItems}{' '}
              {summary.totalItems === 1 ? 'item' : 'items'})
            </h2>
          </div>
          {cart.length > 0 && (
            <button
              type="button"
              onClick={onClearCart}
              className="text-xs font-semibold text-[#C62832] hover:underline"
            >
              Clear Bag
            </button>
          )}
        </div>

        {cart.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-neutral-200 bg-[#F9F9F9] px-4 py-8 text-center dark:border-neutral-800 dark:bg-[#17171A]">
            <MascotCartVisual
              cart={[]}
              reducedMotion={reducedMotion}
              compact
              showInteractiveControls={false}
            />
            <h3 className="mt-4 text-base font-bold text-[#202020] dark:text-white">
              Your shopping bag is currently empty
            </h3>
            <p className="mt-1 max-w-md text-xs text-neutral-500 dark:text-neutral-400">
              Browse Bikaner House&apos;s 3,805 daily essentials or add 3 sample PDF products to
              preview the live 3D bag, delivery pricing, and Bikaner Rewards calculation.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={(e) => quickFillSample(e.currentTarget.getBoundingClientRect())}
                className="rounded-lg bg-[#C62832] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A51E27]"
              >
                Add 3 Sample PDF Items
              </button>
              <button
                type="button"
                onClick={() => onNavigateScreen('categories')}
                className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-[#202020] dark:border-neutral-700 dark:bg-[#111113] dark:text-white"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        ) : (
          <div className={`grid gap-6 ${isMobileViewport ? 'grid-cols-1' : 'lg:grid-cols-12'}`}>
            <div className={isMobileViewport ? 'space-y-3' : 'space-y-3 lg:col-span-8'}>
              {cart.map(({ product, quantity }) => {
                const validDiscount = calculateValidDiscount(product.mrp, product.salePrice);
                return (
                  <div
                    key={product.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-[#17171A] sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        {product.category}
                      </div>
                      <h3 className="text-sm font-semibold text-[#202020] dark:text-white">
                        {product.name}
                      </h3>
                      <div className="flex items-baseline gap-2 text-xs">
                        <span className="tabular-nums font-bold text-[#202020] dark:text-white">
                          {formatINR(product.salePrice)}
                        </span>
                        {validDiscount !== null && (
                          <>
                            <span className="tabular-nums text-neutral-400 line-through">
                              MRP {formatINR(product.mrp)}
                            </span>
                            <span className="tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                              {validDiscount}% OFF
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <div className="inline-flex items-center rounded-lg border border-neutral-300 dark:border-neutral-700">
                        <button
                          type="button"
                          aria-label={`Decrement ${product.name}`}
                          onClick={() => onDecrement(product.id)}
                          className="flex h-8 w-8 items-center justify-center hover:text-[#C62832]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="tabular-nums w-8 text-center text-xs font-bold">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increment ${product.name}`}
                          onClick={() => onIncrement(product.id)}
                          className="flex h-8 w-8 items-center justify-center hover:text-[#C62832]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="tabular-nums w-20 text-right text-sm font-bold">
                        {formatINR(product.salePrice * quantity)}
                      </div>

                      <button
                        type="button"
                        aria-label={`Remove ${product.name}`}
                        onClick={() => onRemove(product.id)}
                        className="text-neutral-400 hover:text-[#C62832]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <aside
              className={`space-y-4 rounded-xl border border-neutral-200 bg-[#F9F9F9] p-5 dark:border-neutral-800 dark:bg-[#17171A] ${
                isMobileViewport ? '' : 'lg:col-span-4'
              }`}
            >
              <div className="flex justify-center">
                <MascotCartVisual
                  cart={cart}
                  reducedMotion={reducedMotion}
                  compact
                  showInteractiveControls={false}
                />
              </div>

              <h3 className="text-sm font-bold text-[#202020] dark:text-white">Order Summary</h3>
              <dl className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <dt className="text-neutral-500 dark:text-neutral-400">
                    MRP Total ({summary.totalItems} items)
                  </dt>
                  <dd className="tabular-nums font-medium">{formatINR(summary.mrpTotal)}</dd>
                </div>
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <dt>Verified Savings</dt>
                  <dd className="tabular-nums font-semibold">-{formatINR(summary.totalSavings)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-neutral-500 dark:text-neutral-400">Home Delivery / Pickup</dt>
                  <dd className="font-medium text-neutral-700 dark:text-neutral-300">
                    ₹20 (≤2 km) · ₹0 Pickup
                  </dd>
                </div>
                <div className="flex justify-between border-t border-neutral-200 pt-2.5 text-sm font-bold dark:border-neutral-700">
                  <dt>Eligible Product Subtotal</dt>
                  <dd className="tabular-nums">{formatINR(summary.subtotal)}</dd>
                </div>
              </dl>

              <div className="rounded-lg bg-white p-3 text-[11px] text-neutral-700 ring-1 ring-[#C62832]/20 dark:bg-[#111113] dark:text-neutral-300 dark:ring-[#C62832]/30">
                <div className="flex items-center justify-between font-bold text-[#C62832] dark:text-[#FCA5A5]">
                  <span>Estimated Bikaner Rewards</span>
                  <span className="tabular-nums">+{estimatedPoints} pts</span>
                </div>
                <p className="mt-1 text-neutral-500 dark:text-neutral-400">
                  {summary.subtotal > 100
                    ? '1 point per ₹50 on eligible products above ₹100 (excl. delivery). Valid 3 months.'
                    : `Add ${formatINR(Math.max(1, 101 - summary.subtotal))} more (strictly > ₹100) to unlock Bikaner Rewards points.`}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onNavigateScreen('checkout')}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#C62832] py-2.5 text-xs font-semibold text-white transition hover:bg-[#A51E27]"
              >
                <span>Proceed to Delivery &amp; Checkout</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateScreen('categories')}
                className="w-full rounded-lg border border-neutral-300 py-2 text-xs font-semibold text-[#202020] hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
              >
                Continue Shopping
              </button>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}

export function CheckoutWireframe({
  cart,
  isMobileViewport,
  deliveryConfig,
  rewardsConfig,
  onPlaceOrder,
  onClearCart,
  onNavigateScreen,
}: WireframeSharedProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(2);
  const [customerName, setCustomerName] = useState('Aarav Debbarma');
  const [customerPhone, setCustomerPhone] = useState('+91 98620 12345');
  const [customerEmail, setCustomerEmail] = useState('customer@example.com');
  const [fulfillment, setFulfillment] = useState<'delivery' | 'pickup'>('delivery');
  const [distanceKm, setDistanceKm] = useState<number>(1.5);
  const [deliveryAddress, setDeliveryAddress] = useState(
    'Ramnagar Road No. 4, Near Krishnanagar Kali Bari, Agartala 799001'
  );
  const [paymentMethod, setPaymentMethod] = useState<'online' | 'cod' | 'store'>('online');
  const [placedResult, setPlacedResult] = useState<{
    orderId: string;
    creditedPoints: number;
    rewardNote: string;
    fulfillment: 'delivery' | 'pickup';
    deliveryFeeLabel: string;
  } | null>(null);

  const summary = getCartSummary(cart);
  const effectiveSubtotal = summary.subtotal > 0 ? summary.subtotal : 250; // Allows testing checkout even before adding items
  const isUsingSampleSubtotal = summary.subtotal === 0;

  const deliveryQuote = useMemo(
    () => calculateDeliveryQuote(fulfillment, fulfillment === 'delivery' ? distanceKm : 0, deliveryConfig),
    [fulfillment, distanceKm, deliveryConfig]
  );

  const estimatedPoints = rewardsConfig.programmeActive
    ? calculateEarnedRewardPoints(effectiveSubtotal)
    : 0;

  const payableTotal =
    deliveryQuote.totalFeeInr !== null ? effectiveSubtotal + deliveryQuote.totalFeeInr : null;

  const steps: Array<{ num: 1 | 2 | 3 | 4; label: string }> = [
    { num: 1, label: 'Customer Info' },
    { num: 2, label: 'Delivery / Pickup' },
    { num: 3, label: 'Payment Method' },
    { num: 4, label: 'Review & Confirm' },
  ];

  const handleConfirmOrder = () => {
    const res = onPlaceOrder({
      customerName,
      fulfillment,
      distanceKm: fulfillment === 'delivery' ? distanceKm : 0,
      deliveryFeeInr: deliveryQuote.totalFeeInr,
      deliveryConfirmationRequired: deliveryQuote.requiresStoreConfirmation,
      eligibleProductAmount: effectiveSubtotal,
      paymentMethod,
      paymentStatus: paymentMethod === 'online' ? 'PAID' : 'UNPAID',
    });
    setPlacedResult({
      ...res,
      fulfillment,
      deliveryFeeLabel: deliveryQuote.label,
    });
    if (cart.length > 0) {
      onClearCart();
    }
  };

  return (
    <div className="space-y-6 bg-white p-4 text-[#202020] dark:bg-[#111113] dark:text-neutral-100 sm:p-6">
      <div className="border-b border-neutral-200 pb-4 dark:border-neutral-800">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C62832]">
          Distance-Based Home Delivery (₹20 ≤ 2 km) &amp; Free Store Pickup
        </p>
        <h2 className="text-xl font-bold text-[#202020] dark:text-white">
          Home Delivery &amp; Store Pickup Checkout
        </h2>
      </div>

      {/* Stepper */}
      <div className={`grid gap-2 ${isMobileViewport ? 'grid-cols-2' : 'grid-cols-4'}`}>
        {steps.map((s) => (
          <button
            key={s.num}
            type="button"
            onClick={() => setStep(s.num)}
            className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-xs font-semibold transition ${
              step === s.num
                ? 'border-[#C62832] bg-[#C62832] text-white'
                : 'border-neutral-200 bg-[#F9F9F9] text-neutral-700 hover:border-[#C62832] dark:border-neutral-800 dark:bg-[#17171A] dark:text-neutral-300'
            }`}
          >
            <span className="tabular-nums flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-black/10 text-[11px] font-bold">
              {s.num}
            </span>
            <span className="truncate">{s.label}</span>
          </button>
        ))}
      </div>

      <div className={`grid gap-6 ${isMobileViewport ? 'grid-cols-1' : 'lg:grid-cols-12'}`}>
        <div
          className={`space-y-4 rounded-xl border border-neutral-200 p-5 dark:border-neutral-800 ${
            isMobileViewport ? '' : 'lg:col-span-8'
          }`}
        >
          {step === 1 && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold">Step 1 · Customer Details</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs dark:border-neutral-700 dark:bg-[#17171A]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400">
                    Mobile Number (WhatsApp / Updates)
                  </label>
                  <input
                    type="text"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs dark:border-neutral-700 dark:bg-[#17171A]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400">
                    Email Address (Order updates &amp; notifications from {BUSINESS_INFO.email})
                  </label>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs dark:border-neutral-700 dark:bg-[#17171A]"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="rounded-lg bg-[#C62832] px-4 py-2 text-xs font-semibold text-white"
              >
                Continue to Delivery / Pickup
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold">Step 2 · Home Delivery vs. Store Pickup</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  data-testid="checkout-fulfillment-delivery"
                  onClick={() => setFulfillment('delivery')}
                  className={`rounded-xl border p-4 text-left transition ${
                    fulfillment === 'delivery'
                      ? 'border-[#C62832] bg-[#C62832]/5'
                      : 'border-neutral-200 dark:border-neutral-800'
                  }`}
                >
                  <Truck className="mb-2 h-5 w-5 text-[#C62832]" />
                  <div className="text-xs font-bold">Home Delivery (Agartala)</div>
                  <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                    ₹20 flat within 2 km of Bikaner House. Beyond 2 km: ₹20 base + distance fee.
                  </p>
                </button>
                <button
                  type="button"
                  data-testid="checkout-fulfillment-pickup"
                  onClick={() => setFulfillment('pickup')}
                  className={`rounded-xl border p-4 text-left transition ${
                    fulfillment === 'pickup'
                      ? 'border-[#C62832] bg-[#C62832]/5'
                      : 'border-neutral-200 dark:border-neutral-800'
                  }`}
                >
                  <Store className="mb-2 h-5 w-5 text-[#C62832]" />
                  <div className="text-xs font-bold">Store Pickup — ₹0 (Free)</div>
                  <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                    Zero delivery charge · Collect at Krishna Nagar store ({BUSINESS_INFO.hoursSummary}).
                  </p>
                </button>
              </div>

              {fulfillment === 'delivery' ? (
                <div className="space-y-3 rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-xs dark:border-neutral-800 dark:bg-[#17171A]">
                  <div>
                    <div className="font-bold text-[#202020] dark:text-white">
                      Origin Store Location
                    </div>
                    <p className="mt-0.5 text-[11px] text-neutral-600 dark:text-neutral-400">
                      {BUSINESS_INFO.address}
                    </p>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-neutral-700 dark:text-neutral-300">
                      Agartala Delivery Address
                    </label>
                    <input
                      type="text"
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs dark:border-neutral-700 dark:bg-[#111113]"
                    />
                  </div>

                  {/* Road Distance Simulator & Maps Distance Matrix API Placeholder */}
                  <div className="space-y-2 rounded-lg border border-neutral-200 bg-white p-3 dark:border-neutral-700 dark:bg-[#111113]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor="checkout-distance-range"
                        className="font-semibold text-[#202020] dark:text-white"
                      >
                        Estimated Road Distance from Bikaner House
                      </label>
                      <span
                        data-testid="checkout-distance-value"
                        className="tabular-nums rounded bg-[#C62832]/10 px-2 py-0.5 font-bold text-[#C62832] dark:text-[#FCA5A5]"
                      >
                        {distanceKm.toFixed(1)} km
                      </span>
                    </div>
                    <input
                      id="checkout-distance-range"
                      data-testid="checkout-distance-slider"
                      type="range"
                      min={0.5}
                      max={8}
                      step={0.5}
                      value={distanceKm}
                      onChange={(e) => setDistanceKm(Number(e.target.value))}
                      className="w-full accent-[#C62832]"
                    />
                    <div className="flex justify-between text-[10px] text-neutral-500">
                      <span>0.5 km (₹20)</span>
                      <span>2.0 km boundary (₹20)</span>
                      <span>4.5 km (&gt;2 km)</span>
                      <span>8.0 km</span>
                    </div>

                    <div
                      data-testid="checkout-delivery-quote"
                      className={`mt-2 rounded-lg border p-2.5 text-[11px] ${
                        deliveryQuote.requiresStoreConfirmation
                          ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200'
                          : 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200'
                      }`}
                    >
                      <div className="font-bold">{deliveryQuote.label}</div>
                      <p className="mt-0.5">{deliveryQuote.explanation}</p>
                    </div>

                    <p className="text-[10px] text-neutral-500 dark:text-neutral-400">
                      Automated road-distance lookup placeholder:{' '}
                      <span className="font-mono">
                        {deliveryConfig.mapsApiConfigured
                          ? 'Google Distance Matrix API Enabled (Admin)'
                          : DELIVERY_PLACEHOLDERS.mapsApiConfig}
                      </span>
                    </p>
                  </div>
                </div>
              ) : (
                <div
                  data-testid="checkout-pickup-panel"
                  className="space-y-2 rounded-xl border border-emerald-300 bg-emerald-50/70 p-4 text-xs dark:border-emerald-800 dark:bg-emerald-950/25"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-900 dark:text-emerald-200">
                      Store Pickup Selected — ₹0 Delivery Charge
                    </span>
                    <span className="tabular-nums rounded bg-emerald-700 px-2 py-0.5 text-[10px] font-bold text-white">
                      FREE
                    </span>
                  </div>
                  <p className="font-medium text-neutral-700 dark:text-neutral-200">
                    Pickup Address: {BUSINESS_INFO.address}
                  </p>
                  <p className="text-[11px] text-neutral-600 dark:text-neutral-400">
                    Store Hours: {BUSINESS_INFO.hoursSummary}. Once packed, our Admin marks your
                    order <strong>Ready for Pickup</strong> and you can track it live under Account
                    &amp; Pickup Status.
                  </p>
                </div>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="rounded-lg border border-neutral-300 px-4 py-2 text-xs font-semibold dark:border-neutral-700"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="rounded-lg bg-[#C62832] px-4 py-2 text-xs font-semibold text-white"
                >
                  Continue to Payment
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold">Step 3 · Online &amp; Offline Payment Options</h3>
              <div className="space-y-2.5 text-xs">
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-neutral-200 p-3 dark:border-neutral-800">
                  <input
                    type="radio"
                    name="pay"
                    checked={paymentMethod === 'online'}
                    onChange={() => setPaymentMethod('online')}
                    className="mt-0.5 accent-[#C62832]"
                  />
                  <div>
                    <div className="font-bold">
                      Online Payment — UPI / Cards / Net Banking ([INSERT PAYMENT GATEWAY])
                    </div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Paid online: eligible Bikaner Rewards points (+{estimatedPoints} pts) credit
                      immediately upon successful payment verification.
                    </p>
                  </div>
                </label>

                <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-neutral-200 p-3 dark:border-neutral-800">
                  <input
                    type="radio"
                    name="pay"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    className="mt-0.5 accent-[#C62832]"
                  />
                  <div>
                    <div className="font-bold">Cash on Delivery (Offline)</div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Pay on doorstep delivery in Agartala. Rewards points credit once Admin marks
                      order Paid &amp; Delivered (unpaid orders never receive points).
                    </p>
                  </div>
                </label>

                <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-neutral-200 p-3 dark:border-neutral-800">
                  <input
                    type="radio"
                    name="pay"
                    checked={paymentMethod === 'store'}
                    onChange={() => setPaymentMethod('store')}
                    className="mt-0.5 accent-[#C62832]"
                  />
                  <div>
                    <div className="font-bold">Pay at Store Counter (Store Pickup)</div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Pay when collecting at Bikaner House, Krishna Nagar. Rewards credit upon
                      in-store payment completion.
                    </p>
                  </div>
                </label>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="rounded-lg border border-neutral-300 px-4 py-2 text-xs font-semibold dark:border-neutral-700"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="rounded-lg bg-[#C62832] px-4 py-2 text-xs font-semibold text-white"
                >
                  Review &amp; Confirm Order
                </button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold">Step 4 · Order Review &amp; Confirmation</h3>

              {placedResult ? (
                <div
                  data-testid="order-confirmation-box"
                  className="space-y-3 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-xs text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-100"
                >
                  <div className="flex items-center gap-2 text-sm font-bold">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    <span>Order {placedResult.orderId} Confirmed!</span>
                  </div>
                  <p>
                    Fulfillment:{' '}
                    <strong>
                      {placedResult.fulfillment === 'pickup'
                        ? 'Store Pickup (₹0 Free)'
                        : `Home Delivery (${placedResult.deliveryFeeLabel})`}
                    </strong>
                  </p>
                  <p>{placedResult.rewardNote}</p>
                  <p className="text-[11px] text-emerald-800 dark:text-emerald-300">
                    Support notifications route through <strong>{BUSINESS_INFO.email}</strong> &amp;{' '}
                    {BUSINESS_INFO.phone}.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onNavigateScreen('account')}
                      className="rounded-lg bg-[#C62832] px-3.5 py-1.5 font-semibold text-white"
                    >
                      Track Order / Pickup Status
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigateScreen('rewards')}
                      className="rounded-lg border border-emerald-600 px-3.5 py-1.5 font-semibold"
                    >
                      View Bikaner Rewards Ledger
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <dl className="space-y-2 rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-xs dark:border-neutral-800 dark:bg-[#17171A]">
                    <div className="flex justify-between">
                      <dt className="text-neutral-500">Customer</dt>
                      <dd className="font-semibold">{customerName}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-neutral-500">Fulfillment</dt>
                      <dd className="font-semibold">
                        {fulfillment === 'delivery'
                          ? `Home Delivery (${distanceKm.toFixed(1)} km)`
                          : 'Store Pickup (Krishna Nagar, Agartala)'}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-neutral-500">Eligible Product Amount</dt>
                      <dd className="tabular-nums font-semibold">
                        {formatINR(effectiveSubtotal)}{' '}
                        {isUsingSampleSubtotal ? '(Sample preview cart)' : ''}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-neutral-500">Delivery Charge</dt>
                      <dd className="font-semibold text-[#C62832] dark:text-[#FCA5A5]">
                        {deliveryQuote.label}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-neutral-500">Bikaner Rewards (excl. delivery)</dt>
                      <dd className="tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                        {paymentMethod === 'online'
                          ? `+${estimatedPoints} pts credited on order`
                          : `+${estimatedPoints} pts credited once paid`}
                      </dd>
                    </div>
                  </dl>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      data-testid="confirm-order-button"
                      onClick={handleConfirmOrder}
                      className="rounded-lg bg-[#C62832] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A51E27]"
                    >
                      Confirm Order &amp; Sync Rewards
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="rounded-lg border border-neutral-300 px-4 py-2 text-xs font-semibold dark:border-neutral-700"
                    >
                      Change Delivery / Pickup
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        <aside
          data-testid="checkout-summary-card"
          className={`space-y-3 rounded-xl border border-neutral-200 bg-[#F9F9F9] p-4 text-xs dark:border-neutral-800 dark:bg-[#17171A] ${
            isMobileViewport ? '' : 'lg:col-span-4'
          }`}
        >
          <div className="flex items-center gap-2 font-bold">
            <CreditCard className="h-4 w-4 text-[#C62832]" />
            <span>Transparent Bill Summary</span>
          </div>
          <dl className="space-y-1.5">
            <div className="flex justify-between">
              <dt className="text-neutral-500">Product Subtotal</dt>
              <dd className="tabular-nums font-semibold">{formatINR(effectiveSubtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-500">Delivery Charge</dt>
              <dd className="tabular-nums font-semibold">
                {deliveryQuote.totalFeeInr !== null
                  ? formatINR(deliveryQuote.totalFeeInr)
                  : 'Pending (>2 km)'}
              </dd>
            </div>
            <div className="flex justify-between border-t border-neutral-200 pt-2 text-sm font-bold dark:border-neutral-700">
              <dt>Estimated Total</dt>
              <dd className="tabular-nums">
                {payableTotal !== null
                  ? formatINR(payableTotal)
                  : `${formatINR(effectiveSubtotal)} + delivery`}
              </dd>
            </div>
          </dl>
          <div className="rounded-lg border border-[#C62832]/20 bg-white p-2.5 text-[11px] dark:bg-[#111113]">
            <div className="font-bold text-[#C62832] dark:text-[#FCA5A5]">
              Bikaner Rewards: +{estimatedPoints} pts
            </div>
            <p className="mt-0.5 text-neutral-500 dark:text-neutral-400">
              Calculated strictly on eligible product amount ({formatINR(effectiveSubtotal)}),
              excluding delivery charge.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

export function AccountTrackingWireframe({
  isMobileViewport,
  storeOrders,
  onNavigateScreen,
}: WireframeSharedProps) {
  const [tab, setTab] = useState<'auth' | 'profile' | 'orders'>('orders');

  const getStepIndex = (status: StoreOrderRecord['status']) => {
    switch (status) {
      case 'PLACED':
        return 0;
      case 'CONFIRMED':
        return 1;
      case 'PACKED':
        return 2;
      case 'READY_FOR_PICKUP':
      case 'OUT_FOR_DELIVERY':
        return 3;
      case 'DELIVERED':
        return 4;
      default:
        return -1;
    }
  };

  return (
    <div className="space-y-5 bg-white p-4 text-[#202020] dark:bg-[#111113] dark:text-neutral-100 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-neutral-200 pb-4 dark:border-neutral-800">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C62832]">
            Customer Account · Live Delivery &amp; Store Pickup Tracking
          </p>
          <h2 className="text-xl font-bold">My Account, Store Pickup &amp; Order Timeline</h2>
        </div>
        <div className="flex gap-2 text-xs">
          {(
            [
              ['auth', 'Login / Register'],
              ['profile', 'Profile & Addresses'],
              ['orders', `Orders (${storeOrders.length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-lg px-3 py-1.5 font-semibold ${
                tab === id
                  ? 'bg-[#C62832] text-white'
                  : 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'auth' && (
        <div className="mx-auto max-w-md space-y-4 rounded-xl border border-neutral-200 p-5 dark:border-neutral-800">
          <div className="flex items-center gap-3">
            <div className="h-10 w-12 rounded bg-white p-1 ring-1 ring-neutral-200">
              <img src={ASSETS.logo} alt="Bikaner House Logo" className="h-full w-full object-contain" />
            </div>
            <div>
              <h3 className="text-sm font-bold">Sign in to Bikaner House</h3>
              <p className="text-[11px] text-neutral-500">
                Register · Sign In · Password Reset via {BUSINESS_INFO.email}
              </p>
            </div>
          </div>
          <div className="space-y-2.5 text-xs">
            <input
              type="text"
              readOnly
              value="Phone Number or Email"
              className="w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 dark:border-neutral-700 dark:bg-[#17171A]"
            />
            <input
              type="password"
              readOnly
              value="••••••••"
              className="w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 dark:border-neutral-700 dark:bg-[#17171A]"
            />
            <button
              type="button"
              disabled
              className="w-full rounded-lg bg-[#C62832] py-2 font-semibold text-white opacity-90"
            >
              Sign In (Auth Ready)
            </button>
          </div>
        </div>
      )}

      {tab === 'profile' && (
        <div className={`grid gap-4 ${isMobileViewport ? 'grid-cols-1' : 'md:grid-cols-2'}`}>
          <div className="space-y-2 rounded-xl border border-neutral-200 p-4 text-xs dark:border-neutral-800">
            <div className="flex items-center gap-2 font-bold">
              <User className="h-4 w-4 text-[#C62832]" />
              <span>Customer Profile</span>
            </div>
            <p className="text-neutral-500 dark:text-neutral-400">
              Editable name, verified phone/WhatsApp number, and email for Bikaner House order &amp;
              pickup alerts.
            </p>
          </div>
          <div className="space-y-2 rounded-xl border border-neutral-200 p-4 text-xs dark:border-neutral-800">
            <div className="flex items-center gap-2 font-bold">
              <MapPin className="h-4 w-4 text-[#C62832]" />
              <span>Official Store Pickup Location</span>
            </div>
            <p className="text-neutral-600 dark:text-neutral-300">{BUSINESS_INFO.address}</p>
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="space-y-4">
          {storeOrders.map((order) => {
            const activeIdx = getStepIndex(order.status);
            const timelineLabels =
              order.fulfillment === 'pickup'
                ? ['Order Placed', 'Confirmed', 'Packed', 'Ready for Pickup', 'Collected']
                : ['Order Placed', 'Confirmed', 'Packed', 'Out for Delivery', 'Delivered'];
            return (
              <div
                key={order.orderId}
                className="space-y-3 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-mono font-bold">{order.orderId}</span>
                    <span className="ml-2 text-neutral-500">
                      {order.fulfillment === 'pickup'
                        ? 'Store Pickup (₹0 Free)'
                        : `Home Delivery (${order.distanceKm?.toFixed(1) ?? '?'} km · ${
                            order.deliveryFeeInr !== null ? formatINR(order.deliveryFeeInr) : 'Fee pending'
                          })`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums font-semibold text-neutral-700 dark:text-neutral-300">
                      Products: {formatINR(order.eligibleProductAmount)}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                        order.status === 'READY_FOR_PICKUP'
                          ? 'bg-emerald-600 text-white'
                          : order.status === 'CANCELLED'
                            ? 'bg-neutral-200 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400'
                            : 'bg-[#C62832]/10 text-[#C62832] dark:text-[#FCA5A5]'
                      }`}
                    >
                      {order.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>

                {order.fulfillment === 'pickup' && (
                  <p className="text-[11px] text-neutral-600 dark:text-neutral-400">
                    Pickup Counter: {BUSINESS_INFO.address}
                  </p>
                )}

                {order.status === 'CANCELLED' ? (
                  <div className="rounded-lg bg-neutral-100 p-2.5 text-[11px] text-neutral-600 dark:bg-neutral-900 dark:text-neutral-400">
                    Order cancelled — any earned Bikaner Rewards points were automatically reversed.
                  </div>
                ) : (
                  <div className={`grid gap-2 ${isMobileViewport ? 'grid-cols-1' : 'grid-cols-5'}`}>
                    {timelineLabels.map((label, i) => {
                      const done = i <= activeIdx;
                      return (
                        <div
                          key={label}
                          className={`rounded-lg border p-2.5 text-xs ${
                            done
                              ? 'border-emerald-300 bg-emerald-50/70 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200'
                              : 'border-neutral-200 bg-neutral-50 text-neutral-500 dark:border-neutral-800 dark:bg-[#17171A] dark:text-neutral-400'
                          }`}
                        >
                          <div className="mb-0.5 flex items-center gap-1 font-bold">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            <span>Step {i + 1}</span>
                          </div>
                          <div>{label}</div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => onNavigateScreen('admin')}
              className="text-xs font-semibold text-[#C62832] hover:underline"
            >
              Update Pickup / Order Status in Admin Dashboard →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function RewardsWireframe({
  isMobileViewport,
  rewardsLedger,
  rewardsConfig,
}: WireframeSharedProps) {
  const [calcAmount, setCalcAmount] = useState<number>(250);
  const summary = useMemo(
    () => computeRewardsSummary(rewardsLedger, '2026-12-08', rewardsConfig.programmeActive),
    [rewardsLedger, rewardsConfig.programmeActive]
  );

  const calcPoints = calculateEarnedRewardPoints(calcAmount);
  const exampleAmounts = [50, 100, 101, 150, 200, 250, 300, 500, 1000];

  return (
    <div
      data-testid="bikaner-rewards-dashboard"
      className="space-y-5 bg-white p-4 text-[#202020] dark:bg-[#111113] dark:text-neutral-100 sm:p-6"
    >
      {/* Hero Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#FFF0F1] via-[#FDE6E8] to-[#FFF7F2] p-6 ring-1 ring-[#C62832]/15 dark:from-[#3A1217] dark:via-[#2A1216] dark:to-[#1C1416]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#C62832] dark:text-[#FCA5A5]">
              Bikaner Rewards ·{' '}
              {summary.programmeStatus === 'ONGOING'
                ? 'Ongoing Programme (Active)'
                : 'Paused by Admin'}
            </p>
            <h2 className="text-2xl font-bold">Earn 1 Point per ₹50 Spent Above ₹100</h2>
            <p className="max-w-xl text-xs text-neutral-700 dark:text-neutral-300">
              Shop above <strong>₹100</strong> on eligible products (after discounts, excluding
              delivery charges) to earn <strong>1 reward point for every ₹50</strong>. Each point
              credit remains valid for <strong>3 calendar months</strong>.
            </p>
          </div>
          <div className="rounded-xl bg-white px-5 py-3.5 text-center shadow-xs ring-1 ring-neutral-200 dark:bg-[#161618] dark:ring-neutral-700">
            <div className="text-[11px] font-medium text-neutral-500">Available Points</div>
            <div
              data-testid="rewards-available-points"
              className="tabular-nums mt-0.5 text-3xl font-bold text-[#C62832]"
            >
              {summary.availablePoints} pts
            </div>
            <div className="mt-0.5 text-[10px] text-neutral-500">Read-only verified balance</div>
          </div>
        </div>
      </div>

      {/* Upcoming 3-Month Expiry Notification Banner */}
      {summary.upcomingExpiryPoints > 0 && summary.nearestExpiryDate && (
        <div
          data-testid="rewards-expiry-alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/35 dark:text-amber-100"
        >
          <div className="flex items-center gap-2.5">
            <Clock className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              <strong>Upcoming Points Expiry:</strong>{' '}
              <span className="tabular-nums font-bold">{summary.upcomingExpiryPoints} pts</span>{' '}
              will expire on <span className="font-mono font-bold">{summary.nearestExpiryDate}</span>{' '}
              (3-month individual credit validity). Expired points are automatically removed and
              cannot be redeemed.
            </span>
          </div>
        </div>
      )}

      {/* 4 Core Rewards Metrics */}
      <div className={`grid gap-3.5 ${isMobileViewport ? 'grid-cols-2' : 'sm:grid-cols-4'}`}>
        {[
          { label: 'Available Points', value: `${summary.availablePoints} pts`, accent: true },
          { label: 'Total Points Earned', value: `${summary.totalEarned} pts`, accent: false },
          { label: 'Points Redeemed', value: `${summary.totalRedeemed} pts`, accent: false },
          { label: 'Points Expired (3 mo)', value: `${summary.totalExpired} pts`, accent: false },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800"
          >
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">{kpi.label}</div>
            <div
              className={`tabular-nums mt-1 text-2xl font-bold ${
                kpi.accent ? 'text-[#C62832]' : 'text-[#202020] dark:text-white'
              }`}
            >
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Interactive Points Calculator + Earning Table + Configurable Redemption Placeholders */}
      <div className={`grid gap-5 ${isMobileViewport ? 'grid-cols-1' : 'lg:grid-cols-12'}`}>
        <div
          className={`space-y-3 rounded-xl border border-neutral-200 p-4 text-xs dark:border-neutral-800 ${
            isMobileViewport ? '' : 'lg:col-span-6'
          }`}
        >
          <div className="flex items-center gap-2 font-bold">
            <Calculator className="h-4 w-4 text-[#C62832]" />
            <span>Live Bikaner Rewards Calculator</span>
          </div>
          <div className="flex items-center gap-3">
            <label htmlFor="rewards-calc-input" className="text-neutral-600 dark:text-neutral-400">
              Eligible Product Spend (₹):
            </label>
            <input
              id="rewards-calc-input"
              data-testid="rewards-calc-input"
              type="number"
              min={0}
              max={100000}
              value={calcAmount}
              onChange={(e) => setCalcAmount(Math.max(0, Number(e.target.value) || 0))}
              className="tabular-nums w-28 rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 font-bold dark:border-neutral-700 dark:bg-[#17171A]"
            />
            <span
              data-testid="rewards-calc-output"
              className="tabular-nums rounded-lg bg-[#C62832] px-3 py-1.5 font-bold text-white"
            >
              {calcPoints} {calcPoints === 1 ? 'pt' : 'pts'}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {exampleAmounts.map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setCalcAmount(amt)}
                className={`tabular-nums rounded border px-2 py-1 text-[11px] font-medium transition ${
                  calcAmount === amt
                    ? 'border-[#C62832] bg-[#C62832] text-white'
                    : 'border-neutral-200 hover:border-[#C62832] dark:border-neutral-700'
                }`}
              >
                ₹{amt} → {calculateEarnedRewardPoints(amt)} pts
              </button>
            ))}
          </div>
          <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
            Rule: Purchases of ₹100 or less earn <strong>0 points</strong>. Strictly above ₹100
            earns <code>FLOOR(eligibleAmount / 50)</code>. Delivery fees do not earn points.
          </p>
        </div>

        {/* Admin-Configurable Redemption Placeholders (Zero Invented Conversion Values) */}
        <div
          className={`space-y-3 rounded-xl border border-neutral-200 bg-[#F9F9F9] p-4 text-xs dark:border-neutral-800 dark:bg-[#17171A] ${
            isMobileViewport ? '' : 'lg:col-span-6'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold">
              <Award className="h-4 w-4 text-[#C62832]" />
              <span>Redemption Terms (Admin-Configurable)</span>
            </div>
            <span className="text-[10px] font-semibold uppercase text-neutral-500">
              No Invented Values
            </span>
          </div>
          <dl className="space-y-2 text-[11px]">
            <div>
              <dt className="font-semibold text-neutral-600 dark:text-neutral-400">
                Redeemable Points Rule
              </dt>
              <dd className="font-mono text-[#202020] dark:text-neutral-200">
                {rewardsConfig.pointsRedeemable}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-neutral-600 dark:text-neutral-400">
                Redemption Value in Rupees
              </dt>
              <dd className="font-mono text-[#202020] dark:text-neutral-200">
                {rewardsConfig.redemptionValueInRupees}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-neutral-600 dark:text-neutral-400">
                Minimum Redemption Requirement
              </dt>
              <dd className="font-mono text-[#202020] dark:text-neutral-200">
                {rewardsConfig.minRedemptionRequirement}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-neutral-600 dark:text-neutral-400">
                Redemption Limits
              </dt>
              <dd className="font-mono text-[#202020] dark:text-neutral-200">
                {rewardsConfig.redemptionLimits}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Points Transaction Ledger */}
      <div className="rounded-xl border border-neutral-200 p-4 text-xs dark:border-neutral-800">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold">Points Transaction Ledger (Read-Only Verified History)</h3>
          <span className="inline-flex items-center gap-1 text-[11px] text-neutral-500">
            <Lock className="h-3 w-3" />
            Duplicate credits blocked · Cancelled orders auto-reversed
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left">
            <thead>
              <tr className="border-b border-neutral-200 text-[11px] text-neutral-500 dark:border-neutral-800">
                <th className="py-2">Date</th>
                <th className="py-2">Type</th>
                <th className="py-2">Order Ref</th>
                <th className="py-2">3-Month Expiry</th>
                <th className="py-2">Note</th>
                <th className="py-2 text-right">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {rewardsLedger.map((tx) => {
                const isExpired =
                  tx.type === 'EARN' && tx.expiryDate !== null && tx.expiryDate < '2026-12-08';
                return (
                  <tr key={tx.id}>
                    <td className="tabular-nums py-2">{tx.creditDate}</td>
                    <td className="py-2 font-semibold">
                      <span
                        className={
                          tx.type === 'EARN'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-[#C62832] dark:text-[#FCA5A5]'
                        }
                      >
                        {tx.type}
                      </span>
                    </td>
                    <td className="font-mono py-2">{tx.orderId}</td>
                    <td className="tabular-nums py-2">
                      {tx.expiryDate ? (
                        <span className={isExpired ? 'text-neutral-400 line-through' : ''}>
                          {tx.expiryDate} {isExpired ? '(Expired)' : ''}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-2 text-neutral-600 dark:text-neutral-400">{tx.note}</td>
                    <td
                      className={`tabular-nums py-2 text-right font-bold ${
                        tx.points > 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-[#C62832] dark:text-[#FCA5A5]'
                      }`}
                    >
                      {tx.points > 0 ? `+${tx.points}` : tx.points}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

interface ChatMsg {
  sender: 'bot' | 'user';
  text: string;
}

export function ChatbotWireframe({ products, isMobileViewport }: WireframeSharedProps) {
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      sender: 'bot',
      text: 'Hello! Welcome to Bikaner House. How can I help you with your shopping today?',
    },
  ]);
  const [input, setInput] = useState('');
  const [showEscalation, setShowEscalation] = useState(false);

  // Live Human Escalation Form wired to POST /api/support-enquiry
  const [escName, setEscName] = useState('');
  const [escContact, setEscContact] = useState('');
  const [escMessage, setEscMessage] = useState('');
  const [escSubmitting, setEscSubmitting] = useState(false);
  const [escStatus, setEscStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const handleAsk = (rawText: string) => {
    const q = rawText.trim();
    if (!q) return;
    const lower = q.toLowerCase();

    let reply = '';
    if (lower.includes('hour') || lower.includes('open') || lower.includes('time')) {
      reply = `Bikaner House is open Monday to Sunday from 9 AM to 11 PM at ${BUSINESS_INFO.address}`;
    } else if (lower.includes('address') || lower.includes('location') || lower.includes('where')) {
      reply = `You can visit us at ${BUSINESS_INFO.address}, call/WhatsApp ${BUSINESS_INFO.phone}, or email ${BUSINESS_INFO.email}.`;
    } else if (lower.includes('reward') || lower.includes('point') || lower.includes('loyalty')) {
      reply =
        'Bikaner Rewards: Orders strictly above ₹100 earn 1 reward point per ₹50 spent on eligible products (excluding delivery). Individual points remain valid for 3 calendar months. Redemption rupee values are set by the store owner in Admin.';
    } else if (lower.includes('delivery') || lower.includes('fee') || lower.includes('charge') || lower.includes('pickup')) {
      reply =
        'Home Delivery is ₹20 flat within 2 km of Bikaner House (Krishna Nagar, Agartala). Beyond 2 km, ₹20 base + distance-based fee applies. Store Pickup is completely FREE (₹0)!';
    } else {
      const cleaned = lower
        .replace(/\b(price|cost|of|do|you|have|sell|stock|is|available|how|much|for)\b/g, ' ')
        .trim();
      const matches = filterAndSortProducts(products, {
        query: cleaned || q,
        flag: 'CLEAN_ONLY',
      }).slice(0, 3);

      if (matches.length > 0) {
        const lines = matches
          .map(
            (m: PdfProduct) =>
              `• ${m.name} — ${formatINR(m.salePrice)} (MRP ${formatINR(m.mrp)})`
          )
          .join('\n');
        reply = `From our verified Bikaner House PDF catalogue, I found:\n${lines}`;
      } else {
        reply = `I could not confirm that exact item in the verified PDF rows. You can reach our store team on Phone/WhatsApp ${BUSINESS_INFO.phone}, email ${BUSINESS_INFO.email}, or submit the Human Support form right here.`;
        setShowEscalation(true);
      }
    }

    setMessages((prev) => [...prev, { sender: 'user', text: q }, { sender: 'bot', text: reply }]);
    setInput('');
  };

  const handleSubmitEscalation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (escSubmitting) return;
    setEscSubmitting(true);
    setEscStatus(null);
    try {
      const resp = await fetch('/api/support-enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: escName,
          contact: escContact,
          topic: 'AI Assistant Human Escalation',
          message: escMessage,
          source: 'chatbot_escalation',
        }),
      });
      const data = (await resp.json()) as { ok?: boolean; note?: string; error?: string };
      if (!resp.ok || !data.ok) {
        setEscStatus({ ok: false, text: data.error || 'Please check your details and try again.' });
      } else {
        setEscStatus({ ok: true, text: data.note || `Sent to ${BUSINESS_INFO.email}.` });
        setEscName('');
        setEscContact('');
        setEscMessage('');
      }
    } catch {
      setEscStatus({
        ok: false,
        text: `Unable to send right now. Please email ${BUSINESS_INFO.email} directly.`,
      });
    } finally {
      setEscSubmitting(false);
    }
  };

  return (
    <div className="space-y-5 bg-white p-4 text-[#202020] dark:bg-[#111113] dark:text-neutral-100 sm:p-6">
      <div className="border-b border-neutral-200 pb-4 dark:border-neutral-800">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C62832]">
          AI Mascot Shopping Assistant &amp; Human Support Escalation
        </p>
        <h2 className="text-xl font-bold">Bikaner Bag AI Chatbot (Strict Zero-Invention Rules)</h2>
      </div>

      <div className={`grid gap-6 ${isMobileViewport ? 'grid-cols-1' : 'lg:grid-cols-12'}`}>
        <div
          className={`flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-[#161618] ${
            isMobileViewport ? '' : 'lg:col-span-7'
          }`}
        >
          <div className="flex items-center justify-between bg-[#C62832] px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <img
                src={ASSETS.mascotEmptyCutout}
                alt="Bikaner House Mascot Chat Avatar"
                className="h-9 w-9 rounded-full bg-white/15 p-1 object-contain"
              />
              <div>
                <div className="text-xs font-bold">Bikaner House Shopping Assistant</div>
                <div className="text-[10px] text-white/85">
                  Grounded strictly in verified store info &amp; 3,805-item PDF
                </div>
              </div>
            </div>
            <MessageCircle className="h-4 w-4 text-white/80" />
          </div>

          <div className="max-h-80 space-y-3 overflow-y-auto bg-[#F9F9F9] p-4 text-xs dark:bg-[#111113]">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] whitespace-pre-line rounded-xl px-3.5 py-2.5 leading-relaxed ${
                    m.sender === 'user'
                      ? 'bg-[#C62832] text-white'
                      : 'border border-neutral-200 bg-white text-[#202020] dark:border-neutral-800 dark:bg-[#1B1B1F] dark:text-neutral-100'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-[#161618]">
            <div className="mb-2 flex flex-wrap gap-1.5">
              {[
                'Price of Amul Butter?',
                'Bikaner Rewards rules?',
                'Home delivery fee?',
                'Do you sell organic saffron?',
              ].map((promptText) => (
                <button
                  key={promptText}
                  type="button"
                  onClick={() => handleAsk(promptText)}
                  className="rounded border border-neutral-200 px-2 py-1 text-[11px] font-medium hover:border-[#C62832] hover:text-[#C62832] dark:border-neutral-700"
                >
                  {promptText}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAsk(input);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about products, rewards, delivery, or store hours..."
                className="flex-1 rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 text-xs focus:border-[#C62832] focus:outline-none dark:border-neutral-700 dark:bg-[#111113]"
              />
              <button
                type="submit"
                aria-label="Send chat message"
                className="inline-flex items-center gap-1 rounded-lg bg-[#C62832] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#A51E27]"
              >
                <Send className="h-3.5 w-3.5" />
                Send
              </button>
            </form>
          </div>
        </div>

        {/* Escalation & Guardrails Panel */}
        <div
          className={`space-y-4 rounded-xl border border-neutral-200 bg-[#F9F9F9] p-4 text-xs dark:border-neutral-800 dark:bg-[#17171A] ${
            isMobileViewport ? '' : 'lg:col-span-5'
          }`}
        >
          <h3 className="font-bold">AI Guardrails &amp; Human Support Escalation</h3>
          <ul className="space-y-2 text-neutral-600 dark:text-neutral-400">
            <li>• Answers only from verified Bikaner House catalogue &amp; store configuration.</li>
            <li>• Never invents stock availability, prices, extra per-km fees, or redemption rupee rates.</li>
            <li>• Routes unanswered escalations securely to {BUSINESS_INFO.email}.</li>
          </ul>

          <form
            onSubmit={handleSubmitEscalation}
            className={`space-y-2.5 rounded-lg border p-3.5 ${
              showEscalation
                ? 'border-[#C62832] bg-white dark:bg-[#111113]'
                : 'border-neutral-200 bg-white dark:border-neutral-800 dark:bg-[#111113]'
            }`}
          >
            <div className="font-bold text-[#C62832]">Human Support Escalation Form</div>
            <p className="text-[11px] text-neutral-500">
              Phone/WhatsApp: <strong>{BUSINESS_INFO.phone}</strong> · Email:{' '}
              <a
                href={`mailto:${BUSINESS_INFO.email}`}
                className="font-semibold text-[#C62832] hover:underline"
              >
                {BUSINESS_INFO.email}
              </a>
            </p>
            <input
              type="text"
              required
              value={escName}
              onChange={(e) => setEscName(e.target.value)}
              placeholder="Your Name"
              className="w-full rounded border border-neutral-300 bg-neutral-50 px-2.5 py-1.5 text-[11px] dark:border-neutral-700 dark:bg-[#17171A]"
            />
            <input
              type="text"
              required
              value={escContact}
              onChange={(e) => setEscContact(e.target.value)}
              placeholder="Phone / WhatsApp or Email"
              className="w-full rounded border border-neutral-300 bg-neutral-50 px-2.5 py-1.5 text-[11px] dark:border-neutral-700 dark:bg-[#17171A]"
            />
            <textarea
              required
              rows={2}
              value={escMessage}
              onChange={(e) => setEscMessage(e.target.value)}
              placeholder="Describe the item or order question..."
              className="w-full rounded border border-neutral-300 bg-neutral-50 px-2.5 py-1.5 text-[11px] dark:border-neutral-700 dark:bg-[#17171A]"
            />
            <button
              type="submit"
              disabled={escSubmitting}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#C62832] py-1.5 text-[11px] font-semibold text-white hover:bg-[#A51E27] disabled:opacity-50"
            >
              {escSubmitting && <Loader2 className="h-3 w-3 animate-spin" />}
              <span>Send to {BUSINESS_INFO.email}</span>
            </button>
            {escStatus && (
              <p
                className={`text-[11px] font-medium ${
                  escStatus.ok
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-[#C62832] dark:text-[#FCA5A5]'
                }`}
              >
                {escStatus.text}
              </p>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}

export function ContactPoliciesWireframe({ isMobileViewport }: WireframeSharedProps) {
  const [policyTab, setPolicyTab] = useState<string>('FAQ');
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [topic, setTopic] = useState('Order / Home Delivery Enquiry');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<{ ok: boolean; text: string } | null>(null);

  const policies = [
    'FAQ',
    'Privacy Policy',
    'Terms & Conditions',
    'Refund & Cancellation',
    'Delivery & Pickup Policy',
  ];

  const handleSubmitContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setSubmitResult(null);
    try {
      const resp = await fetch('/api/support-enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          contact,
          topic,
          message,
          source: 'contact_form',
        }),
      });
      const data = (await resp.json()) as { ok?: boolean; note?: string; error?: string };
      if (!resp.ok || !data.ok) {
        setSubmitResult({
          ok: false,
          text: data.error || 'Please fill in all fields accurately.',
        });
      } else {
        setSubmitResult({
          ok: true,
          text: data.note || `Enquiry recorded for ${BUSINESS_INFO.email}.`,
        });
        setName('');
        setContact('');
        setMessage('');
      }
    } catch {
      setSubmitResult({
        ok: false,
        text: `Network issue submitting enquiry. Please email ${BUSINESS_INFO.email} directly.`,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 bg-white p-4 text-[#202020] dark:bg-[#111113] dark:text-neutral-100 sm:p-6">
      <div className="border-b border-neutral-200 pb-4 dark:border-neutral-800">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C62832]">
          Official Contact Details · Agartala Store &amp; Customer Support
        </p>
        <h2 className="text-xl font-bold">Contact Bikaner House &amp; Store Policies</h2>
      </div>

      <div className={`grid gap-5 ${isMobileViewport ? 'grid-cols-1' : 'md:grid-cols-2'}`}>
        <div className="space-y-3 rounded-xl border border-neutral-200 p-5 text-xs dark:border-neutral-800">
          <h3 className="text-sm font-bold">Verified Store Details</h3>
          <p className="flex items-start gap-2 text-neutral-700 dark:text-neutral-300">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C62832]" />
            <span>{BUSINESS_INFO.address}</span>
          </p>
          <p className="flex items-center gap-2 text-neutral-700 dark:text-neutral-300">
            <Phone className="h-4 w-4 text-[#C62832]" />
            <span>Phone &amp; WhatsApp: {BUSINESS_INFO.phone}</span>
          </p>
          <p className="flex items-center gap-2 text-neutral-700 dark:text-neutral-300">
            <Mail className="h-4 w-4 text-[#C62832]" />
            <a
              href={`mailto:${BUSINESS_INFO.email}`}
              data-testid="official-business-email"
              className="font-semibold text-[#C62832] hover:underline"
            >
              {BUSINESS_INFO.email}
            </a>
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <a
              href={BUSINESS_INFO.googleMapsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bg-[#C62832] px-3 py-1.5 font-semibold text-white"
            >
              Open Google Maps
              <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={BUSINESS_INFO.instagram}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 px-3 py-1.5 font-semibold dark:border-neutral-700"
            >
              <Instagram className="h-3.5 w-3.5 text-[#C62832]" />
              Instagram
            </a>
          </div>

          {/* Opening Hours Compact Summary */}
          <div className="pt-2">
            <h4 className="mb-1.5 font-bold text-[#202020] dark:text-white">
              Opening Hours (7 Days)
            </h4>
            <dl className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {BUSINESS_INFO.openingHours.map((row) => (
                <div key={row.day} className="flex justify-between py-1">
                  <dt className="text-neutral-600 dark:text-neutral-400">{row.day}</dt>
                  <dd className="font-semibold">{row.hours}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* Live Secure Customer Enquiry Form (Backend Routed — Zero Client Secrets) */}
        <form
          onSubmit={handleSubmitContact}
          data-testid="contact-enquiry-form"
          className="space-y-3 rounded-xl border border-neutral-200 bg-[#F9F9F9] p-5 text-xs dark:border-neutral-800 dark:bg-[#17171A]"
        >
          <div>
            <h3 className="text-sm font-bold">Send a Message to Bikaner House</h3>
            <p className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
              Submitted securely via server endpoint to <strong>{BUSINESS_INFO.email}</strong> (no
              email credentials exposed in browser code).
            </p>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold">Your Name</label>
            <input
              type="text"
              required
              data-testid="contact-name-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Priya Saha"
              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs dark:border-neutral-700 dark:bg-[#111113]"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold">
              Phone / WhatsApp or Email
            </label>
            <input
              type="text"
              required
              data-testid="contact-info-input"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="e.g., +91 98620 XXXXX or priya@example.com"
              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs dark:border-neutral-700 dark:bg-[#111113]"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold">Topic</label>
            <select
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs dark:border-neutral-700 dark:bg-[#111113]"
            >
              <option>Order / Home Delivery Enquiry</option>
              <option>Store Pickup Coordination</option>
              <option>Bikaner Rewards Support</option>
              <option>Bulk / Product Availability Request</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold">Message</label>
            <textarea
              required
              rows={3}
              data-testid="contact-message-input"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="How can our Krishna Nagar team help you?"
              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs dark:border-neutral-700 dark:bg-[#111113]"
            />
          </div>

          <button
            type="submit"
            data-testid="contact-submit-button"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#C62832] py-2.5 text-xs font-semibold text-white transition hover:bg-[#A51E27] disabled:opacity-50"
          >
            {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            <span>Submit Customer Enquiry</span>
          </button>

          {submitResult && (
            <div
              data-testid="contact-submit-result"
              className={`rounded-lg border p-2.5 text-[11px] font-medium ${
                submitResult.ok
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200'
                  : 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200'
              }`}
            >
              {submitResult.text}
            </div>
          )}
        </form>
      </div>

      {/* Policies */}
      <div className="space-y-3 rounded-xl border border-neutral-200 p-5 dark:border-neutral-800">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-bold">
            <FileText className="h-4 w-4 text-[#C62832]" />
            Store Policies &amp; Delivery Summary
          </h3>
          <span className="text-[11px] text-neutral-500">Zero fabricated legal clauses</span>
        </div>

        <div className="flex flex-wrap gap-2">
          {policies.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPolicyTab(p)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                policyTab === p
                  ? 'bg-[#C62832] text-white'
                  : 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        <div className="rounded-lg border border-dashed border-neutral-300 bg-[#F9F9F9] p-4 text-xs text-neutral-600 dark:border-neutral-700 dark:bg-[#17171A] dark:text-neutral-400">
          {policyTab === 'Delivery & Pickup Policy' ? (
            <div className="space-y-1.5">
              <strong className="text-[#202020] dark:text-white">
                Bikaner House Delivery &amp; Store Pickup Rules
              </strong>
              <p>• Home Delivery within &amp; up to 2 km of Bikaner House (Krishna Nagar, Agartala): ₹20 flat fee.</p>
              <p>• Home Delivery beyond 2 km: ₹20 base + additional distance-based fee ({DELIVERY_PLACEHOLDERS.extraChargeFormula}).</p>
              <p>• Store Pickup: ₹0 (Free) directly from {BUSINESS_INFO.address}.</p>
            </div>
          ) : (
            <>
              <strong className="text-[#202020] dark:text-white">{policyTab} — Hold for Later</strong>
              <p className="mt-1">
                This page is structured and admin-editable. Official Bikaner House{' '}
                {policyTab.toLowerCase()} text will be published once provided by the store owner.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

interface AdminEnquiryEntry {
  id: string;
  name: string;
  contact: string;
  topic: string;
  message: string;
  createdAt: string;
}

export function AdminDashboardWireframe({
  products,
  isMobileViewport,
  deliveryConfig,
  rewardsConfig,
  storeOrders,
  onUpdateDeliveryConfig,
  onUpdateRewardsConfig,
  onUpdateOrderStatus,
}: WireframeSharedProps) {
  const [adminTab, setAdminTab] = useState<'overview' | 'flagged' | 'orders' | 'rewards' | 'cms'>(
    'rewards'
  );
  const [extraRateInput, setExtraRateInput] = useState<string>(
    deliveryConfig.extraRatePerKmInr !== null ? String(deliveryConfig.extraRatePerKmInr) : ''
  );
  const [enquiries, setEnquiries] = useState<AdminEnquiryEntry[]>([]);

  useEffect(() => {
    if (adminTab !== 'cms') return;
    let active = true;
    fetch('/api/support-enquiries')
      .then((r) => r.json())
      .then((data: { enquiries?: AdminEnquiryEntry[] }) => {
        if (active && Array.isArray(data.enquiries)) {
          setEnquiries(data.enquiries);
        }
      })
      .catch(() => {
        // Ignore transient fetch errors
      });
    return () => {
      active = false;
    };
  }, [adminTab]);

  const flaggedSample = useMemo(
    () =>
      products
        .filter(
          (p) =>
            p.flags.includes('SALE_EXCEEDS_MRP') ||
            p.flags.includes('NOT_FOR_SALE') ||
            p.flags.includes('ZERO_OR_MISSING_SALE')
        )
        .slice(0, 6),
    [products]
  );

  return (
    <div className="space-y-5 bg-white p-4 text-[#202020] dark:bg-[#111113] dark:text-neutral-100 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-4 dark:border-neutral-800">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#C62832] text-white">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C62832]">
              Protected Admin Controls · Delivery, Rewards &amp; Pickup Pipeline
            </p>
            <h2 className="text-xl font-bold">Bikaner House Store Admin Dashboard</h2>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500">
          <Lock className="h-3.5 w-3.5" />
          Customers cannot modify reward balances or pricing rules
        </span>
      </div>

      {/* Admin Module Navigation */}
      <div className="flex flex-wrap gap-2 text-xs">
        {(
          [
            ['rewards', 'Rewards & Delivery Rules'],
            ['orders', `Orders & Pickup (${storeOrders.length})`],
            ['flagged', `PDF Review Queue (${auditSummary.flagCounts.SALE_EXCEEDS_MRP + auditSummary.flagCounts.NOT_FOR_SALE})`],
            ['cms', 'Business Email & Inbox'],
            ['overview', 'Overview KPIs'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setAdminTab(id)}
            className={`rounded-lg px-3 py-1.5 font-semibold ${
              adminTab === id
                ? 'bg-[#C62832] text-white'
                : 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {adminTab === 'overview' && (
        <div className={`grid gap-3.5 ${isMobileViewport ? 'grid-cols-2' : 'sm:grid-cols-4'}`}>
          {[
            { label: 'Catalog SKUs Imported', value: '3,805' },
            { label: 'Flagged for Price Review', value: '524' },
            { label: 'GST-Suspect Audit Rows', value: '1,379' },
            { label: 'Active Orders', value: String(storeOrders.length) },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800"
            >
              <div className="text-[11px] text-neutral-500">{stat.label}</div>
              <div className="tabular-nums mt-1.5 text-2xl font-bold">{stat.value}</div>
            </div>
          ))}
        </div>
      )}

      {adminTab === 'flagged' && (
        <div className="space-y-3 rounded-xl border border-neutral-200 p-4 text-xs dark:border-neutral-800">
          <div className="flex items-center gap-2 font-bold text-[#C62832]">
            <AlertTriangle className="h-4 w-4" />
            <span>Quarantined PDF Anomalies (Sample from Real Data)</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] text-left">
              <thead>
                <tr className="border-b border-neutral-200 text-[11px] text-neutral-500 dark:border-neutral-800">
                  <th className="py-2">Product Name</th>
                  <th className="py-2 text-right">PDF MRP</th>
                  <th className="py-2 text-right">PDF Sale</th>
                  <th className="py-2">Flags</th>
                  <th className="py-2 text-right">Planned Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {flaggedSample.map((row) => (
                  <tr key={row.id}>
                    <td className="py-2 font-medium">{row.name}</td>
                    <td className="tabular-nums py-2 text-right">{formatINR(row.mrp)}</td>
                    <td className="tabular-nums py-2 text-right font-semibold">
                      {formatINR(row.salePrice)}
                    </td>
                    <td className="py-2 font-semibold text-[#C62832]">{row.flags.join(', ')}</td>
                    <td className="py-2 text-right text-neutral-500">Edit / Publish / Hide</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {adminTab === 'orders' && (
        <div className="space-y-3 rounded-xl border border-neutral-200 p-4 text-xs dark:border-neutral-800">
          <div className="flex items-center gap-2 font-bold">
            <Package className="h-4 w-4 text-[#C62832]" />
            <span>Live Order &amp; Store Pickup Pipeline</span>
          </div>
          <div className="space-y-2.5">
            {storeOrders.map((ord) => (
              <div
                key={ord.orderId}
                className="flex flex-col justify-between gap-3 rounded-lg border border-neutral-200 bg-neutral-50 p-3 dark:border-neutral-800 dark:bg-[#17171A] sm:flex-row sm:items-center"
              >
                <div className="space-y-0.5">
                  <div className="font-mono font-bold">
                    {ord.orderId} ·{' '}
                    <span className="font-sans font-semibold">{ord.customerName}</span>
                  </div>
                  <div className="text-[11px] text-neutral-500">
                    {ord.fulfillment === 'pickup'
                      ? 'Store Pickup (₹0)'
                      : `Home Delivery (${ord.distanceKm?.toFixed(1) ?? '?'} km)`}{' '}
                    · Products {formatINR(ord.eligibleProductAmount)} · Status:{' '}
                    <strong className="text-[#C62832]">{ord.status.replace(/_/g, ' ')}</strong>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ord.fulfillment === 'pickup' && (
                    <button
                      type="button"
                      onClick={() => onUpdateOrderStatus(ord.orderId, 'READY_FOR_PICKUP')}
                      className="rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                    >
                      Mark Ready for Pickup
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onUpdateOrderStatus(ord.orderId, 'DELIVERED')}
                    className="rounded-md border border-neutral-300 bg-white px-2.5 py-1 text-[11px] font-semibold hover:border-[#C62832] dark:border-neutral-700 dark:bg-[#111113]"
                  >
                    Mark Delivered / Paid
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateOrderStatus(ord.orderId, 'CANCELLED')}
                    className="rounded-md border border-[#C62832]/40 px-2.5 py-1 text-[11px] font-semibold text-[#C62832] hover:bg-[#C62832] hover:text-white"
                  >
                    Cancel &amp; Reverse Rewards
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {adminTab === 'rewards' && (
        <div className="space-y-4">
          {/* Delivery Pricing Config */}
          <div className="space-y-3 rounded-xl border border-neutral-200 p-4 text-xs dark:border-neutral-800">
            <div className="flex items-center gap-2 font-bold">
              <Truck className="h-4 w-4 text-[#C62832]" />
              <span>Home Delivery Pricing Config (Agartala Store)</span>
            </div>
            <p className="text-[11px] text-neutral-600 dark:text-neutral-400">
              Base Rule Locked: <strong>₹{deliveryConfig.baseFeeInr} flat</strong> within{' '}
              <strong>{deliveryConfig.baseRadiusKm} km</strong> · Store Pickup: <strong>₹0 (Free)</strong>.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                  Extra Charge Beyond 2 km (₹ / km) — leave empty to hold confirmation
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={0}
                    max={500}
                    value={extraRateInput}
                    onChange={(e) => setExtraRateInput(e.target.value)}
                    placeholder={DELIVERY_PLACEHOLDERS.extraChargeFormula}
                    className="flex-1 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs dark:border-neutral-700 dark:bg-[#17171A]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = extraRateInput.trim();
                      const parsed = trimmed === '' ? null : Math.max(0, Number(trimmed));
                      onUpdateDeliveryConfig({
                        ...deliveryConfig,
                        extraRatePerKmInr: parsed !== null && Number.isFinite(parsed) ? parsed : null,
                      });
                    }}
                    className="rounded-lg bg-[#C62832] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Apply
                  </button>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                  Distance Calculation Provider
                </label>
                <div className="rounded-lg border border-dashed border-neutral-300 bg-neutral-50 px-3 py-1.5 font-mono text-[11px] dark:border-neutral-700 dark:bg-[#17171A]">
                  {DELIVERY_PLACEHOLDERS.mapsApiConfig}
                </div>
              </div>
            </div>
          </div>

          {/* Bikaner Rewards Config */}
          <div className="space-y-3 rounded-xl border border-neutral-200 p-4 text-xs dark:border-neutral-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold">
                <Gift className="h-4 w-4 text-[#C62832]" />
                <span>Bikaner Rewards Config (Redemption Placeholders)</span>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={rewardsConfig.programmeActive}
                  onChange={(e) =>
                    onUpdateRewardsConfig({
                      ...rewardsConfig,
                      programmeActive: e.target.checked,
                    })
                  }
                  className="accent-[#C62832]"
                />
                Programme Ongoing (Active)
              </label>
            </div>
            <p className="text-[11px] text-neutral-500">
              Earning rule active: Spend strictly &gt; ₹100 → 1 point per ₹50 (excl. delivery).
              Individual points expire after 3 calendar months. Configure redemption values below:
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  ['pointsRedeemable', 'How Many Points Can Be Redeemed'],
                  ['redemptionValueInRupees', 'Redemption Value in Rupees'],
                  ['minRedemptionRequirement', 'Minimum Redemption Requirement'],
                  ['redemptionLimits', 'Redemption Limits (If Applicable)'],
                ] as const
              ).map(([fieldKey, label]) => (
                <div key={fieldKey}>
                  <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                    {label}
                  </label>
                  <input
                    type="text"
                    value={rewardsConfig[fieldKey]}
                    onChange={(e) =>
                      onUpdateRewardsConfig({
                        ...rewardsConfig,
                        [fieldKey]: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-1.5 font-mono text-[11px] dark:border-neutral-700 dark:bg-[#17171A]"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {adminTab === 'cms' && (
        <div className="space-y-4 rounded-xl border border-neutral-200 p-4 text-xs dark:border-neutral-800">
          <div className="flex items-center gap-2 font-bold">
            <Settings className="h-4 w-4 text-[#C62832]" />
            <span>Official Domain, Business Contact &amp; Recent Support Inbox</span>
          </div>
          <p className="text-neutral-600 dark:text-neutral-400">
            Official Domain: <strong className="font-mono text-[#202020] dark:text-white">{BUSINESS_INFO.website}</strong>{' '}
            ({BUSINESS_INFO.deployment.dnsStatus}) · Phone/WhatsApp:{' '}
            <strong>{BUSINESS_INFO.phone}</strong> · Official Email:{' '}
            <strong className="text-[#C62832]">{BUSINESS_INFO.email}</strong>.
          </p>

          <div className="grid gap-2.5 rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-[11px] dark:border-neutral-800 dark:bg-[#17171A] sm:grid-cols-2">
            <div>
              <span className="font-semibold text-neutral-500">Registrar / DNS Provider:</span>
              <div className="mt-0.5 font-mono text-[#202020] dark:text-neutral-200">
                {BUSINESS_INFO.deployment.registrarDnsPlaceholder}
              </div>
            </div>
            <div>
              <span className="font-semibold text-neutral-500">Auth Redirect URI:</span>
              <div className="mt-0.5 font-mono text-[#202020] dark:text-neutral-200">
                {BUSINESS_INFO.deployment.authRedirectUri}
              </div>
            </div>
            <div>
              <span className="font-semibold text-neutral-500">Firebase Authorized Domains:</span>
              <div className="mt-0.5 font-mono text-[#202020] dark:text-neutral-200">
                {BUSINESS_INFO.deployment.firebaseAuthorizedDomains.join(', ')}
              </div>
            </div>
            <div>
              <span className="font-semibold text-neutral-500">Payment Callback URL:</span>
              <div className="mt-0.5 font-mono text-[#202020] dark:text-neutral-200">
                {BUSINESS_INFO.deployment.paymentCallbackUrl}
              </div>
            </div>
          </div>

          <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
            Public homepage promotional banner slot is currently disabled and removed from customer views.
            Canonical SEO, <span className="font-mono">sitemap.xml</span>, and{' '}
            <span className="font-mono">robots.txt</span> point to{' '}
            <span className="font-mono">{BUSINESS_INFO.website}</span> (DNS verification required before going live).
          </p>

          <div className="space-y-2">
            <div className="font-bold text-[#202020] dark:text-white">
              Recent Customer Enquiries Routed to {BUSINESS_INFO.email} ({enquiries.length})
            </div>
            {enquiries.length === 0 ? (
              <p className="rounded-lg bg-neutral-50 p-3 text-[11px] text-neutral-500 dark:bg-[#17171A]">
                No customer enquiries submitted in this session yet. Submit a message on the Contact
                or AI Chatbot page to verify live backend routing.
              </p>
            ) : (
              <div className="space-y-2">
                {enquiries.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-neutral-200 bg-neutral-50 p-3 dark:border-neutral-800 dark:bg-[#17171A]"
                  >
                    <div className="flex justify-between font-semibold">
                      <span>
                        {item.name} ({item.contact}) — {item.topic}
                      </span>
                      <span className="font-mono text-[10px] text-neutral-500">{item.id}</span>
                    </div>
                    <p className="mt-1 text-neutral-600 dark:text-neutral-300">{item.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
