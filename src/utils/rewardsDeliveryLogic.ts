/**
 * Pure domain logic for Bikaner House Rewards Strategy & Home Delivery Pricing.
 *
 * Rewards rules (authoritative):
 * - Eligible purchase amount MUST be strictly greater than ₹100 (product amount after discounts, excluding delivery).
 * - Reward points = Math.floor(eligibleAmount / 50) when eligibleAmount > 100, else 0.
 * - Individual points expire exactly 3 calendar months after their credit date.
 * - Programme validity is ongoing until disabled by Admin.
 * - Redemption conversion rate & limits remain admin-configurable placeholders (never invented).
 *
 * Delivery rules (authoritative):
 * - Store Pickup: ₹0 (no home delivery charge).
 * - Home Delivery <= 2 km: ₹20 flat fee.
 * - Home Delivery > 2 km: ₹20 base + admin-configured additional distance fee (or pending confirmation if unconfigured).
 */

export const REWARDS_PLACEHOLDERS = {
  pointsRedeemable: '[INSERT HOW MANY POINTS CAN BE REDEEMED]',
  redemptionValueInRupees: '[INSERT REDEMPTION VALUE IN RUPEES]',
  minRedemptionRequirement: '[INSERT MINIMUM REDEMPTION REQUIREMENT]',
  redemptionLimits: '[INSERT ANY REDEMPTION LIMITS, IF APPLICABLE]',
} as const;

export const DELIVERY_PLACEHOLDERS = {
  extraChargeFormula: '[INSERT EXTRA DELIVERY CHARGE PER KM OR DISTANCE SLAB]',
  mapsApiConfig: '[INSERT GOOGLE MAPS / DISTANCE MATRIX API CONFIGURATION]',
} as const;

export type RewardTransactionType = 'EARN' | 'REDEEM' | 'REVERSAL';

export interface RewardTransaction {
  id: string;
  orderId: string;
  type: RewardTransactionType;
  points: number; // positive for EARN, negative for REDEEM / REVERSAL
  eligibleAmount: number;
  creditDate: string; // ISO date YYYY-MM-DD
  expiryDate: string | null; // ISO date YYYY-MM-DD (creditDate + 3 months for EARN)
  note: string;
}

export interface RewardsDashboardSummary {
  availablePoints: number;
  totalEarned: number;
  totalRedeemed: number;
  totalExpired: number;
  upcomingExpiryPoints: number;
  nearestExpiryDate: string | null;
  programmeStatus: 'ONGOING' | 'PAUSED';
  activeBatches: Array<{
    transactionId: string;
    orderId: string;
    remainingPoints: number;
    creditDate: string;
    expiryDate: string;
    daysUntilExpiry: number;
  }>;
}

export interface OrderRewardInput {
  orderId: string;
  eligibleProductAmount: number; // post-discount product subtotal, EXCLUDING delivery fee
  paymentStatus: 'PAID' | 'UNPAID' | 'PENDING' | 'FAILED';
  orderStatus: 'PLACED' | 'CONFIRMED' | 'PACKED' | 'READY_FOR_PICKUP' | 'DELIVERED' | 'CANCELLED' | 'REFUNDED';
  creditDate: string; // YYYY-MM-DD
}

export interface DeliveryPricingConfig {
  baseRadiusKm: number; // 2 km
  baseFeeInr: number; // ₹20
  extraRatePerKmInr: number | null; // null until store owner provides extra rate
  mapsApiConfigured: boolean;
}

export const DEFAULT_DELIVERY_CONFIG: DeliveryPricingConfig = {
  baseRadiusKm: 2,
  baseFeeInr: 20,
  extraRatePerKmInr: null,
  mapsApiConfigured: false,
};

export interface DeliveryQuote {
  fulfillment: 'delivery' | 'pickup';
  distanceKm: number | null;
  baseFeeInr: number;
  extraFeeInr: number | null;
  totalFeeInr: number | null; // null when > 2 km and extra rate is unconfigured
  requiresStoreConfirmation: boolean;
  label: string;
  explanation: string;
}

/**
 * Computes reward points for an eligible post-discount product amount (excluding delivery).
 * Rule: strictly > ₹100 qualifies -> FLOOR(amount / 50).
 */
export function calculateEarnedRewardPoints(eligibleProductAmount: number): number {
  if (!Number.isFinite(eligibleProductAmount) || eligibleProductAmount <= 100) {
    return 0;
  }
  return Math.floor(eligibleProductAmount / 50);
}

/**
 * Adds exactly 3 calendar months to a YYYY-MM-DD date string safely (clamping month-end days).
 */
export function addThreeCalendarMonths(isoDate: string): string {
  const [yStr, mStr, dStr] = isoDate.split('-');
  const year = Number(yStr);
  const monthIndex = Number(mStr) - 1;
  const day = Number(dStr);
  if (!Number.isFinite(year) || !Number.isFinite(monthIndex) || !Number.isFinite(day)) {
    return isoDate;
  }

  const targetMonthTotal = monthIndex + 3;
  const targetYear = year + Math.floor(targetMonthTotal / 12);
  const targetMonth = targetMonthTotal % 12;
  const maxDaysInTargetMonth = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(day, maxDaysInTargetMonth);

  const mm = String(targetMonth + 1).padStart(2, '0');
  const dd = String(clampedDay).padStart(2, '0');
  return `${targetYear}-${mm}-${dd}`;
}

function parseIsoUtcMs(isoDate: string): number {
  const [y, m, d] = isoDate.split('-').map(Number);
  return Date.UTC(y || 2026, (m || 1) - 1, d || 1);
}

/**
 * Credits reward points once for a PAID, non-cancelled eligible order.
 * Prevents duplicate credits for the same orderId and rejects unpaid/cancelled/refunded orders.
 */
export function creditOrderRewards(
  ledger: readonly RewardTransaction[],
  order: OrderRewardInput
): {
  nextLedger: RewardTransaction[];
  creditedPoints: number;
  reason: string;
} {
  if (order.paymentStatus !== 'PAID') {
    return {
      nextLedger: [...ledger],
      creditedPoints: 0,
      reason: 'Points are not credited for unpaid orders.',
    };
  }
  if (order.orderStatus === 'CANCELLED' || order.orderStatus === 'REFUNDED') {
    return {
      nextLedger: [...ledger],
      creditedPoints: 0,
      reason: 'Cancelled or refunded orders do not earn points.',
    };
  }

  const alreadyCredited = ledger.some(
    (tx) => tx.orderId === order.orderId && tx.type === 'EARN'
  );
  if (alreadyCredited) {
    return {
      nextLedger: [...ledger],
      creditedPoints: 0,
      reason: `Reward points were already credited once for order ${order.orderId}.`,
    };
  }

  const points = calculateEarnedRewardPoints(order.eligibleProductAmount);
  if (points <= 0) {
    return {
      nextLedger: [...ledger],
      creditedPoints: 0,
      reason: 'Eligible product total must be strictly greater than ₹100 to earn points.',
    };
  }

  const expiryDate = addThreeCalendarMonths(order.creditDate);
  const tx: RewardTransaction = {
    id: `RWD-EARN-${order.orderId}`,
    orderId: order.orderId,
    type: 'EARN',
    points,
    eligibleAmount: order.eligibleProductAmount,
    creditDate: order.creditDate,
    expiryDate,
    note: `Earned on eligible purchase of ₹${order.eligibleProductAmount.toFixed(2)} (expires ${expiryDate})`,
  };

  return {
    nextLedger: [tx, ...ledger],
    creditedPoints: points,
    reason: `Credited ${points} reward point(s) for order ${order.orderId}.`,
  };
}

/**
 * Reverses previously earned points when an order is cancelled or refunded (idempotent).
 */
export function reverseOrderRewards(
  ledger: readonly RewardTransaction[],
  orderId: string,
  reversalDate: string
): {
  nextLedger: RewardTransaction[];
  reversedPoints: number;
  reason: string;
} {
  const earnedTx = ledger.find((tx) => tx.orderId === orderId && tx.type === 'EARN');
  if (!earnedTx) {
    return {
      nextLedger: [...ledger],
      reversedPoints: 0,
      reason: `No earned reward transaction found for order ${orderId}.`,
    };
  }
  const alreadyReversed = ledger.some(
    (tx) => tx.orderId === orderId && tx.type === 'REVERSAL'
  );
  if (alreadyReversed) {
    return {
      nextLedger: [...ledger],
      reversedPoints: 0,
      reason: `Rewards for order ${orderId} were already reversed.`,
    };
  }

  const reversalTx: RewardTransaction = {
    id: `RWD-REV-${orderId}`,
    orderId,
    type: 'REVERSAL',
    points: -earnedTx.points,
    eligibleAmount: earnedTx.eligibleAmount,
    creditDate: reversalDate,
    expiryDate: null,
    note: `Reversed ${earnedTx.points} pts due to cancelled/refunded order ${orderId}`,
  };

  return {
    nextLedger: [reversalTx, ...ledger],
    reversedPoints: earnedTx.points,
    reason: `Reversed ${earnedTx.points} reward point(s) for order ${orderId}.`,
  };
}

/**
 * Computes accurate FIFO reward balances, expired points, and upcoming expiry (within 30 days)
 * relative to `asOfDate` (YYYY-MM-DD). Expired points are never redeemable.
 */
export function computeRewardsSummary(
  ledger: readonly RewardTransaction[],
  asOfDate: string,
  programmeActive = true
): RewardsDashboardSummary {
  const nowMs = parseIsoUtcMs(asOfDate);
  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;

  // Map reversed orders so cancelled earn batches are excluded
  const reversedOrders = new Set(
    ledger.filter((tx) => tx.type === 'REVERSAL').map((tx) => tx.orderId)
  );

  // Chronological EARN batches (oldest first for FIFO redemption consumption)
  const earnBatches = ledger
    .filter((tx) => tx.type === 'EARN' && !reversedOrders.has(tx.orderId))
    .map((tx) => ({
      transactionId: tx.id,
      orderId: tx.orderId,
      originalPoints: tx.points,
      remainingPoints: tx.points,
      creditDate: tx.creditDate,
      expiryDate: tx.expiryDate ?? addThreeCalendarMonths(tx.creditDate),
      expiryMs: parseIsoUtcMs(tx.expiryDate ?? addThreeCalendarMonths(tx.creditDate)),
    }))
    .sort((a, b) => a.expiryMs - b.expiryMs);

  const totalEarned = earnBatches.reduce((sum, b) => sum + b.originalPoints, 0);

  // Consume REDEEM transactions chronologically against non-expired batches at redemption time
  const redeems = ledger
    .filter((tx) => tx.type === 'REDEEM')
    .map((tx) => ({
      points: Math.abs(tx.points),
      redeemMs: parseIsoUtcMs(tx.creditDate),
    }))
    .sort((a, b) => a.redeemMs - b.redeemMs);

  let totalRedeemed = 0;
  for (const r of redeems) {
    let toConsume = r.points;
    for (const batch of earnBatches) {
      if (toConsume <= 0) break;
      if (batch.remainingPoints <= 0) continue;
      if (batch.expiryMs < r.redeemMs) continue; // expired before redemption date
      const used = Math.min(batch.remainingPoints, toConsume);
      batch.remainingPoints -= used;
      toConsume -= used;
      totalRedeemed += used;
    }
  }

  let availablePoints = 0;
  let totalExpired = 0;
  let upcomingExpiryPoints = 0;
  let nearestExpiryDate: string | null = null;
  const activeBatches: RewardsDashboardSummary['activeBatches'] = [];

  for (const batch of earnBatches) {
    if (batch.remainingPoints <= 0) continue;
    if (batch.expiryMs < nowMs) {
      totalExpired += batch.remainingPoints;
    } else {
      availablePoints += batch.remainingPoints;
      const daysUntilExpiry = Math.ceil((batch.expiryMs - nowMs) / (24 * 60 * 60 * 1000));
      activeBatches.push({
        transactionId: batch.transactionId,
        orderId: batch.orderId,
        remainingPoints: batch.remainingPoints,
        creditDate: batch.creditDate,
        expiryDate: batch.expiryDate,
        daysUntilExpiry,
      });
      if (batch.expiryMs - nowMs <= thirtyDaysMs) {
        upcomingExpiryPoints += batch.remainingPoints;
        if (!nearestExpiryDate || batch.expiryDate < nearestExpiryDate) {
          nearestExpiryDate = batch.expiryDate;
        }
      }
    }
  }

  return {
    availablePoints,
    totalEarned,
    totalRedeemed,
    totalExpired,
    upcomingExpiryPoints,
    nearestExpiryDate,
    programmeStatus: programmeActive ? 'ONGOING' : 'PAUSED',
    activeBatches,
  };
}

/**
 * Calculates Home Delivery vs. Store Pickup charges using Bikaner House rules:
 * - Store Pickup: ₹0 always.
 * - Home Delivery <= 2 km: ₹20 flat.
 * - Home Delivery > 2 km: ₹20 base + admin-configured extra fee (or pending confirmation if unconfigured).
 */
export function calculateDeliveryQuote(
  fulfillment: 'delivery' | 'pickup',
  distanceKm: number | null,
  config: DeliveryPricingConfig = DEFAULT_DELIVERY_CONFIG
): DeliveryQuote {
  if (fulfillment === 'pickup') {
    return {
      fulfillment: 'pickup',
      distanceKm: 0,
      baseFeeInr: 0,
      extraFeeInr: 0,
      totalFeeInr: 0,
      requiresStoreConfirmation: false,
      label: '₹0 (Free Store Pickup)',
      explanation:
        'Collect your order directly from Bikaner House, Krishna Nagar, Agartala with zero home delivery charge.',
    };
  }

  if (distanceKm === null || !Number.isFinite(distanceKm) || distanceKm < 0) {
    return {
      fulfillment: 'delivery',
      distanceKm: null,
      baseFeeInr: config.baseFeeInr,
      extraFeeInr: null,
      totalFeeInr: null,
      requiresStoreConfirmation: true,
      label: '₹20 within 2 km · Enter distance',
      explanation:
        'Home delivery is ₹20 within 2 km of Bikaner House. Beyond 2 km, an additional distance-based fee applies.',
    };
  }

  if (distanceKm <= config.baseRadiusKm) {
    return {
      fulfillment: 'delivery',
      distanceKm,
      baseFeeInr: config.baseFeeInr,
      extraFeeInr: 0,
      totalFeeInr: config.baseFeeInr,
      requiresStoreConfirmation: false,
      label: `₹${config.baseFeeInr} (Within ${config.baseRadiusKm} km)`,
      explanation: `Road distance (${distanceKm.toFixed(1)} km) is within ${config.baseRadiusKm} km of our Krishna Nagar store — flat ₹${config.baseFeeInr} delivery fee.`,
    };
  }

  const extraKm = Math.max(0, distanceKm - config.baseRadiusKm);
  if (config.extraRatePerKmInr === null) {
    return {
      fulfillment: 'delivery',
      distanceKm,
      baseFeeInr: config.baseFeeInr,
      extraFeeInr: null,
      totalFeeInr: null,
      requiresStoreConfirmation: true,
      label: `₹${config.baseFeeInr} base + extra distance fee (To be confirmed)`,
      explanation: `Address is ${distanceKm.toFixed(1)} km away (${extraKm.toFixed(1)} km beyond the 2 km zone). Final delivery fee will be confirmed once ${DELIVERY_PLACEHOLDERS.extraChargeFormula} is set in Admin.`,
    };
  }

  const extraFeeInr = Math.ceil(extraKm) * config.extraRatePerKmInr;
  const totalFeeInr = config.baseFeeInr + extraFeeInr;
  return {
    fulfillment: 'delivery',
    distanceKm,
    baseFeeInr: config.baseFeeInr,
    extraFeeInr,
    totalFeeInr,
    requiresStoreConfirmation: false,
    label: `₹${totalFeeInr} (₹${config.baseFeeInr} base + ₹${extraFeeInr} distance)`,
    explanation: `Road distance ${distanceKm.toFixed(1)} km: ₹${config.baseFeeInr} base (first ${config.baseRadiusKm} km) + ₹${extraFeeInr} for ${Math.ceil(extraKm)} extra km.`,
  };
}

/**
 * Deterministic initial sample reward ledger (dated relative to 2026-12-08)
 * demonstrating active points, upcoming 3-month expiry alert, redeemed points, and expired points.
 */
export function createInitialRewardsLedger(): RewardTransaction[] {
  return [
    {
      id: 'RWD-EARN-BH-2026-1042',
      orderId: 'BH-2026-1042',
      type: 'EARN',
      points: 10,
      eligibleAmount: 520,
      creditDate: '2026-11-28',
      expiryDate: addThreeCalendarMonths('2026-11-28'), // 2027-02-28 (active)
      note: 'Earned on eligible purchase of ₹520.00 (₹50 = 1 pt, excl. delivery)',
    },
    {
      id: 'RWD-EARN-BH-2026-0988',
      orderId: 'BH-2026-0988',
      type: 'EARN',
      points: 6,
      eligibleAmount: 300,
      creditDate: '2026-09-20',
      expiryDate: addThreeCalendarMonths('2026-09-20'), // 2026-12-20 (expiring within 12 days!)
      note: 'Earned on eligible purchase of ₹300.00 (expires 3 months from credit)',
    },
    {
      id: 'RWD-REDEEM-BH-2026-0995',
      orderId: 'BH-2026-0995',
      type: 'REDEEM',
      points: -2,
      eligibleAmount: 240,
      creditDate: '2026-10-10',
      expiryDate: null,
      note: 'Sample redemption entry (Admin redemption conversion configurable)',
    },
    {
      id: 'RWD-EARN-BH-2026-0812',
      orderId: 'BH-2026-0812',
      type: 'EARN',
      points: 4,
      eligibleAmount: 215,
      creditDate: '2026-08-15',
      expiryDate: addThreeCalendarMonths('2026-08-15'), // 2026-11-15 (expired!)
      note: 'Earned on eligible purchase of ₹215.00 (expired after 3 months)',
    },
  ];
}
