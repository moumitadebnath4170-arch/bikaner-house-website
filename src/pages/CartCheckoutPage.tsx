import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  CreditCard,
  Minus,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
  Wallet,
} from 'lucide-react';
import { BUSINESS_INFO } from '../data/businessConfig';
import { BACKEND_CONFIG } from '../services/backendConfig';
import {
  formatINR,
  getCartSummary,
  parsePackSize,
  type CartItem,
} from '../utils/auditLogic';
import {
  DEFAULT_DELIVERY_CONFIG,
  calculateDeliveryQuote,
  calculateEarnedRewardPoints,
  type DeliveryQuote,
} from '../utils/rewardsDeliveryLogic';
import type { SitePageId } from '../utils/siteRouter';

type FulfillmentMode = DeliveryQuote['fulfillment'];
type PaymentOption = 'online' | 'offline';

interface CartCheckoutPageProps {
  cart: readonly CartItem[];
  onIncrement: (productId: number) => void;
  onDecrement: (productId: number) => void;
  onRemove: (productId: number) => void;
  onClearCart: () => void;
  onOrderConfirmed: () => void;
  onNavigate: (page: Exclude<SitePageId, 'not-found'>) => void;
}

interface OfflineOrderConfirmation {
  referenceId: string;
  customerName: string;
  phone: string;
  fulfillment: FulfillmentMode;
  address: string;
  itemCount: number;
  subtotal: number;
  deliveryFee: number | null;
  deliveryConfirmationRequired: boolean;
  estimatedTotal: number;
  estimatedPoints: number;
  paymentLabel: string;
}

export function CartCheckoutPage({
  cart,
  onIncrement,
  onDecrement,
  onRemove,
  onClearCart,
  onOrderConfirmed,
  onNavigate,
}: CartCheckoutPageProps) {
  const summary = getCartSummary(cart);
  const [fulfillment, setFulfillment] = useState<FulfillmentMode>('delivery');
  const [distanceKm, setDistanceKm] = useState<string>('1.5');
  const [paymentMethod, setPaymentMethod] = useState<PaymentOption>('offline');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<OfflineOrderConfirmation | null>(null);

  const numericDistance = Math.max(0, Number(distanceKm) || 0);
  const deliveryQuote = calculateDeliveryQuote(
    fulfillment,
    numericDistance,
    DEFAULT_DELIVERY_CONFIG
  );
  const deliveryCharge = deliveryQuote.totalFeeInr ?? deliveryQuote.baseFeeInr;
  const finalPayable = summary.subtotal + deliveryCharge;
  const estimatedPoints = calculateEarnedRewardPoints(summary.subtotal);

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (cart.length === 0) {
      setFormError('Your shopping bag is empty. Add products before checking out.');
      return;
    }

    if (paymentMethod === 'online' && !BACKEND_CONFIG.paymentGatewayProvider) {
      setFormError(
        'Online payment processing requires a verified backend payment gateway (not yet configured on this static deployment). Please select Offline Payment (Cash on Delivery / Pay at Store) to submit your order request.'
      );
      return;
    }

    const cleanName = customerName.trim();
    const cleanPhone = phone.replace(/[^\d+\s-]/g, '').trim();
    const cleanAddress = deliveryAddress.trim();

    if (cleanName.length < 2) {
      setFormError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (cleanPhone.replace(/\D/g, '').length < 10) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (fulfillment === 'delivery' && cleanAddress.length < 10) {
      setFormError('Please enter your complete delivery address in Agartala.');
      return;
    }

    const refId = `BH-${Date.now().toString(36).toUpperCase().slice(-6)}`;
    setConfirmation({
      referenceId: refId,
      customerName: cleanName,
      phone: cleanPhone,
      fulfillment,
      address: fulfillment === 'delivery' ? cleanAddress : BUSINESS_INFO.address,
      itemCount: summary.totalItems,
      subtotal: summary.subtotal,
      deliveryFee: deliveryQuote.totalFeeInr,
      deliveryConfirmationRequired: deliveryQuote.requiresStoreConfirmation,
      estimatedTotal: finalPayable,
      estimatedPoints,
      paymentLabel:
        fulfillment === 'pickup' ? 'Pay at Store (Offline)' : 'Cash on Delivery (Offline)',
    });
    onClearCart();
    onOrderConfirmed();
  };

  if (confirmation) {
    const whatsappDigits = BUSINESS_INFO.whatsapp.replace(/\D/g, '');
    const whatsappNumber = whatsappDigits.startsWith('91')
      ? whatsappDigits
      : `91${whatsappDigits.replace(/^0+/, '')}`;
    const whatsappText = encodeURIComponent(
      `Hello Bikaner House, I have prepared an offline order request (${confirmation.referenceId}).\nName: ${confirmation.customerName}\nPhone: ${confirmation.phone}\nFulfilment: ${confirmation.fulfillment === 'pickup' ? 'Free Store Pickup' : `Home Delivery (${confirmation.address})`}\nItems: ${confirmation.itemCount}\nProduct Subtotal: ${formatINR(confirmation.subtotal)}\nPayment: ${confirmation.paymentLabel}`
    );

    return (
      <div
        data-testid="order-confirmation-card"
        className="mx-auto max-w-2xl px-4 py-10 sm:px-6 lg:px-8"
      >
        <div className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-xs dark:border-emerald-900/50 dark:bg-[#17171A] sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-xl font-extrabold text-[#171717] dark:text-white">
                Offline Order Request Prepared
              </h1>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Reference ID: <strong className="font-mono">{confirmation.referenceId}</strong>
              </p>
            </div>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
            Because this storefront is running without a live backend order database yet, please
            send your prepared order summary directly to Bikaner House on WhatsApp or call{' '}
            <strong>{BUSINESS_INFO.phone}</strong> so our store team can confirm availability and
            dispatch.
          </p>

          <dl className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-xs dark:border-neutral-800 dark:bg-[#121215]">
            <div>
              <dt className="text-neutral-500 dark:text-neutral-400">Customer</dt>
              <dd className="font-semibold text-[#171717] dark:text-white">
                {confirmation.customerName}
              </dd>
            </div>
            <div>
              <dt className="text-neutral-500 dark:text-neutral-400">Phone</dt>
              <dd className="font-semibold text-[#171717] dark:text-white">{confirmation.phone}</dd>
            </div>
            <div>
              <dt className="text-neutral-500 dark:text-neutral-400">Fulfilment</dt>
              <dd className="font-semibold text-[#171717] dark:text-white">
                {confirmation.fulfillment === 'pickup' ? 'Free Store Pickup (₹0)' : 'Home Delivery'}
              </dd>
            </div>
            <div>
              <dt className="text-neutral-500 dark:text-neutral-400">Payment Method</dt>
              <dd className="font-semibold text-[#171717] dark:text-white">
                {confirmation.paymentLabel}
              </dd>
            </div>
            <div>
              <dt className="text-neutral-500 dark:text-neutral-400">Estimated Payable</dt>
              <dd className="font-bold text-[#BD2938] dark:text-[#F87171]">
                {formatINR(confirmation.estimatedTotal)}
                {confirmation.deliveryConfirmationRequired ? ' + extra distance fee' : ''}
              </dd>
            </div>
            <div>
              <dt className="text-neutral-500 dark:text-neutral-400">Estimated Rewards</dt>
              <dd className="font-semibold text-[#171717] dark:text-white">
                {confirmation.estimatedPoints} pts (upon store completion)
              </dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={`https://wa.me/${whatsappNumber}?text=${whatsappText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-700"
            >
              Send Order on WhatsApp
              <ArrowRight className="h-4 w-4" />
            </a>
            <button
              type="button"
              onClick={() => {
                setConfirmation(null);
                onNavigate('products');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 px-4 py-2.5 text-xs font-semibold text-[#171717] hover:border-[#BD2938] dark:border-neutral-700 dark:text-neutral-200"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="cart-page"
      className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8"
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-neutral-200 pb-4 dark:border-neutral-800">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#171717] dark:text-white sm:text-3xl">
            Shopping Cart &amp; Checkout
          </h1>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Your shopping bag is saved automatically in your browser. Choose Home Delivery or Free
            Store Pickup below.
          </p>
        </div>
        {cart.length > 0 && (
          <button
            type="button"
            onClick={onClearCart}
            className="text-xs font-semibold text-neutral-500 hover:text-[#BD2938] dark:text-neutral-400"
          >
            Clear Bag
          </button>
        )}
      </div>

      {cart.length === 0 ? (
        <div
          data-testid="empty-cart-state"
          className="rounded-2xl border border-neutral-200 bg-white p-10 text-center dark:border-neutral-800 dark:bg-[#17171A]"
        >
          <ShoppingBag className="mx-auto h-10 w-10 text-neutral-300 dark:text-neutral-600" />
          <h2 className="font-display mt-3 text-lg font-bold text-[#171717] dark:text-white">
            Your Bikaner House bag is empty
          </h2>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Add groceries, snacks, beverages, or household essentials to get started.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('products')}
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-[#BD2938] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#9D1F2C]"
          >
            Browse Products
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left: Cart Items List */}
          <div className="space-y-3 lg:col-span-7">
            {cart.map(({ product, quantity }) => {
              const pack = parsePackSize(product.name);
              const lineTotal = product.salePrice * quantity;
              return (
                <div
                  key={product.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-[#17171A]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                      {product.category}
                      {pack ? ` · ${pack}` : ''}
                    </div>
                    <h2 className="truncate text-sm font-bold text-[#171717] dark:text-white">
                      {product.name}
                    </h2>
                    <div className="mt-1 text-xs font-semibold text-[#BD2938] dark:text-[#F87171]">
                      {formatINR(product.salePrice)} × {quantity} = {formatINR(lineTotal)}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <div className="inline-flex items-center rounded-lg border border-neutral-200 bg-neutral-50 dark:border-neutral-700 dark:bg-[#121215]">
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${product.name}`}
                        onClick={() => onDecrement(product.id)}
                        className="flex h-8 w-8 items-center justify-center text-neutral-700 hover:text-[#BD2938] dark:text-neutral-200"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-[24px] text-center text-xs font-bold tabular-nums text-[#171717] dark:text-white">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase quantity of ${product.name}`}
                        onClick={() => onIncrement(product.id)}
                        className="flex h-8 w-8 items-center justify-center text-neutral-700 hover:text-[#BD2938] dark:text-neutral-200"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${product.name} from cart`}
                      onClick={() => onRemove(product.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right: Delivery, Payment & Customer Checkout Form */}
          <form
            onSubmit={handleCheckoutSubmit}
            className="space-y-5 rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-[#17171A] lg:col-span-5"
          >
            {/* Fulfilment Option */}
            <div>
              <h2 className="font-display text-sm font-bold text-[#171717] dark:text-white">
                1. Delivery or Pickup
              </h2>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setFulfillment('delivery')}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                    fulfillment === 'delivery'
                      ? 'border-[#BD2938] bg-[#FFF5F5] dark:bg-[#231215]'
                      : 'border-neutral-200 hover:border-neutral-300 dark:border-neutral-700'
                  }`}
                >
                  <Truck className="h-4 w-4 text-[#BD2938]" />
                  <span className="mt-1.5 text-xs font-bold text-[#171717] dark:text-white">
                    Home Delivery
                  </span>
                  <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    ₹20 within 2 km
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setFulfillment('pickup')}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                    fulfillment === 'pickup'
                      ? 'border-[#BD2938] bg-[#FFF5F5] dark:bg-[#231215]'
                      : 'border-neutral-200 hover:border-neutral-300 dark:border-neutral-700'
                  }`}
                >
                  <Store className="h-4 w-4 text-[#BD2938]" />
                  <span className="mt-1.5 text-xs font-bold text-[#171717] dark:text-white">
                    Store Pickup
                  </span>
                  <span className="text-[11px] text-emerald-700 dark:text-emerald-400">
                    Free (₹0)
                  </span>
                </button>
              </div>

              {fulfillment === 'delivery' && (
                <div className="mt-3">
                  <label
                    htmlFor="delivery-distance-km"
                    className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-300"
                  >
                    Approximate Distance from Krishna Nagar Store (km)
                  </label>
                  <input
                    id="delivery-distance-km"
                    type="number"
                    min="0"
                    max="25"
                    step="0.5"
                    value={distanceKm}
                    onChange={(e) => setDistanceKm(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 text-xs text-[#171717] focus:border-[#BD2938] focus:bg-white focus:outline-none dark:border-neutral-700 dark:bg-[#121215] dark:text-white"
                  />
                  <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                    {deliveryQuote.explanation}
                  </p>
                </div>
              )}
            </div>

            {/* Payment Method */}
            <div>
              <h2 className="font-display text-sm font-bold text-[#171717] dark:text-white">
                2. Payment Method
              </h2>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  data-testid="payment-offline-option"
                  onClick={() => setPaymentMethod('offline')}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                    paymentMethod === 'offline'
                      ? 'border-[#BD2938] bg-[#FFF5F5] dark:bg-[#231215]'
                      : 'border-neutral-200 hover:border-neutral-300 dark:border-neutral-700'
                  }`}
                >
                  <Wallet className="h-4 w-4 text-[#BD2938]" />
                  <span className="mt-1.5 text-xs font-bold text-[#171717] dark:text-white">
                    Offline Payment
                  </span>
                  <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    {fulfillment === 'pickup' ? 'Pay at Store' : 'Cash on Delivery'}
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="payment-online-option"
                  onClick={() => setPaymentMethod('online')}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                    paymentMethod === 'online'
                      ? 'border-[#BD2938] bg-[#FFF5F5] dark:bg-[#231215]'
                      : 'border-neutral-200 hover:border-neutral-300 dark:border-neutral-700'
                  }`}
                >
                  <CreditCard className="h-4 w-4 text-neutral-500" />
                  <span className="mt-1.5 text-xs font-bold text-[#171717] dark:text-white">
                    Online Payment
                  </span>
                  <span className="text-[11px] text-amber-700 dark:text-amber-400">
                    Backend gateway pending
                  </span>
                </button>
              </div>

              {paymentMethod === 'online' && !BACKEND_CONFIG.paymentGatewayProvider && (
                <div
                  data-testid="online-payment-backend-notice"
                  className="mt-2.5 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    Online UPI/Card payments require a live backend payment gateway and are not
                    processed in the browser. We never collect or store card details on this static
                    site. Please select <strong>Offline Payment</strong> to continue.
                  </span>
                </div>
              )}
            </div>

            {/* Customer Details */}
            <div className="space-y-3">
              <h2 className="font-display text-sm font-bold text-[#171717] dark:text-white">
                3. Customer Details
              </h2>
              <div>
                <label
                  htmlFor="checkout-name"
                  className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-300"
                >
                  Full Name *
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter your full name"
                  className="mt-1 w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 text-xs text-[#171717] focus:border-[#BD2938] focus:bg-white focus:outline-none dark:border-neutral-700 dark:bg-[#121215] dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="checkout-phone"
                  className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-300"
                >
                  Mobile Number *
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="mt-1 w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 text-xs text-[#171717] focus:border-[#BD2938] focus:bg-white focus:outline-none dark:border-neutral-700 dark:bg-[#121215] dark:text-white"
                />
              </div>

              {fulfillment === 'delivery' && (
                <div>
                  <label
                    htmlFor="checkout-address"
                    className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-300"
                  >
                    Delivery Address (Agartala) *
                  </label>
                  <textarea
                    id="checkout-address"
                    rows={2}
                    required
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="House / Flat no., Street, Landmark, Agartala"
                    className="mt-1 w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 text-xs text-[#171717] focus:border-[#BD2938] focus:bg-white focus:outline-none dark:border-neutral-700 dark:bg-[#121215] dark:text-white"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="checkout-notes"
                  className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-300"
                >
                  Order Notes (Optional)
                </label>
                <input
                  id="checkout-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Preferred time slot or instructions"
                  className="mt-1 w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 text-xs text-[#171717] focus:border-[#BD2938] focus:bg-white focus:outline-none dark:border-neutral-700 dark:bg-[#121215] dark:text-white"
                />
              </div>
            </div>

            {/* Bill Summary */}
            <div className="space-y-2 border-t border-neutral-200 pt-4 text-xs dark:border-neutral-800">
              <div className="flex justify-between">
                <span className="text-neutral-600 dark:text-neutral-400">
                  Product Subtotal ({summary.totalItems}{' '}
                  {summary.totalItems === 1 ? 'item' : 'items'})
                </span>
                <span className="tabular-nums font-semibold text-[#171717] dark:text-white">
                  {formatINR(summary.subtotal)}
                </span>
              </div>
              {summary.totalSavings > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>Verified MRP Savings</span>
                  <span className="tabular-nums font-semibold">
                    -{formatINR(summary.totalSavings)}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-neutral-600 dark:text-neutral-400">
                  {fulfillment === 'pickup' ? 'Store Pickup' : 'Delivery Charge'}
                </span>
                <span className="tabular-nums font-semibold text-[#171717] dark:text-white">
                  {deliveryQuote.requiresStoreConfirmation
                    ? '₹20 + extra km (store confirmed)'
                    : deliveryCharge === 0
                      ? 'Free (₹0)'
                      : formatINR(deliveryCharge)}
                </span>
              </div>
              <div className="flex justify-between border-t border-neutral-200 pt-2.5 text-sm font-extrabold text-[#171717] dark:border-neutral-800 dark:text-white">
                <span>Final Payable</span>
                <span className="tabular-nums text-[#BD2938] dark:text-[#F87171]">
                  {formatINR(finalPayable)}
                  {deliveryQuote.requiresStoreConfirmation ? '+' : ''}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1 text-[11px] text-neutral-600 dark:text-neutral-400">
                <span className="inline-flex items-center gap-1">
                  <Award className="h-3.5 w-3.5 text-[#BD2938]" />
                  Estimated Bikaner Rewards
                </span>
                <span className="tabular-nums font-semibold text-[#171717] dark:text-white">
                  {estimatedPoints} {estimatedPoints === 1 ? 'point' : 'points'}
                </span>
              </div>
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200"
              >
                {formError}
              </div>
            )}

            <button
              type="submit"
              data-testid="checkout-submit-button"
              disabled={paymentMethod === 'online' && !BACKEND_CONFIG.paymentGatewayProvider}
              className="w-full rounded-xl bg-[#BD2938] px-5 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#9D1F2C] disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
            >
              {paymentMethod === 'online' && !BACKEND_CONFIG.paymentGatewayProvider
                ? 'Online Payment Requires Backend Gateway'
                : 'Prepare Offline Order Request'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
