import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  addThreeCalendarMonths,
  calculateDeliveryQuote,
  calculateEarnedRewardPoints,
  computeRewardsSummary,
  createInitialRewardsLedger,
  creditOrderRewards,
  DEFAULT_DELIVERY_CONFIG,
  reverseOrderRewards,
  type RewardTransaction,
} from './rewardsDeliveryLogic';

describe('calculateEarnedRewardPoints (exact Bikaner Rewards table)', () => {
  it('matches every single example in the updated rewards specification', () => {
    const cases: Array<[number, number]> = [
      [0, 0],
      [50, 0],
      [99.99, 0],
      [100, 0], // must be STRICTLY greater than ₹100
      [100.01, 2],
      [101, 2],
      [150, 3],
      [200, 4],
      [250, 5],
      [300, 6],
      [500, 10],
      [1000, 20],
    ];
    for (const [amount, expected] of cases) {
      assert.equal(
        calculateEarnedRewardPoints(amount),
        expected,
        `₹${amount} should earn ${expected} points`
      );
    }
  });
});

describe('addThreeCalendarMonths & individual point expiry', () => {
  it('adds exactly 3 calendar months including month-end clamping', () => {
    assert.equal(addThreeCalendarMonths('2026-09-20'), '2026-12-20');
    assert.equal(addThreeCalendarMonths('2026-11-30'), '2027-02-28');
    assert.equal(addThreeCalendarMonths('2026-08-15'), '2026-11-15');
  });

  it('tracks available, earned, redeemed, expired, and upcoming 30-day expiry accurately', () => {
    const ledger = createInitialRewardsLedger();
    const summary = computeRewardsSummary(ledger, '2026-12-08');

    // Earned batches: 10 (exp 2027-02-28), 6 (exp 2026-12-20), 4 (exp 2026-11-15) = 20 total
    // Redeem 2 on 2026-10-10 consumes FIFO from 4-pt batch (exp 2026-11-15) -> 2 remain in that batch and expire!
    assert.equal(summary.totalEarned, 20);
    assert.equal(summary.totalRedeemed, 2);
    assert.equal(summary.totalExpired, 2);
    assert.equal(summary.availablePoints, 16);
    assert.equal(summary.upcomingExpiryPoints, 6);
    assert.equal(summary.nearestExpiryDate, '2026-12-20');
    assert.equal(summary.programmeStatus, 'ONGOING');
  });
});

describe('creditOrderRewards & reverseOrderRewards security guards', () => {
  it('blocks unpaid orders, prevents duplicate credits, and reverses cleanly on cancellation', () => {
    let ledger: RewardTransaction[] = [];

    // Unpaid order -> rejected
    const unpaid = creditOrderRewards(ledger, {
      orderId: 'ORD-1',
      eligibleProductAmount: 300,
      paymentStatus: 'UNPAID',
      orderStatus: 'CONFIRMED',
      creditDate: '2026-12-08',
    });
    assert.equal(unpaid.creditedPoints, 0);
    assert.equal(unpaid.nextLedger.length, 0);

    // Paid eligible order -> credits 6 points once
    const paid = creditOrderRewards(ledger, {
      orderId: 'ORD-1',
      eligibleProductAmount: 300,
      paymentStatus: 'PAID',
      orderStatus: 'DELIVERED',
      creditDate: '2026-12-08',
    });
    assert.equal(paid.creditedPoints, 6);
    ledger = paid.nextLedger;

    // Duplicate credit attempt -> blocked
    const dup = creditOrderRewards(ledger, {
      orderId: 'ORD-1',
      eligibleProductAmount: 300,
      paymentStatus: 'PAID',
      orderStatus: 'DELIVERED',
      creditDate: '2026-12-08',
    });
    assert.equal(dup.creditedPoints, 0);
    assert.equal(dup.nextLedger.length, 1);

    // Cancellation reversal -> zeroes out available balance and prevents double reversal
    const rev = reverseOrderRewards(ledger, 'ORD-1', '2026-12-09');
    assert.equal(rev.reversedPoints, 6);
    const afterRevSummary = computeRewardsSummary(rev.nextLedger, '2026-12-09');
    assert.equal(afterRevSummary.availablePoints, 0);

    const rev2 = reverseOrderRewards(rev.nextLedger, 'ORD-1', '2026-12-09');
    assert.equal(rev2.reversedPoints, 0);
  });
});

describe('calculateDeliveryQuote (₹20 within 2km, configurable beyond 2km, ₹0 store pickup)', () => {
  it('charges ₹0 for Store Pickup regardless of distance', () => {
    const quote = calculateDeliveryQuote('pickup', 5.4, DEFAULT_DELIVERY_CONFIG);
    assert.equal(quote.totalFeeInr, 0);
    assert.equal(quote.requiresStoreConfirmation, false);
  });

  it('charges flat ₹20 for Home Delivery within and up to 2 km', () => {
    assert.equal(calculateDeliveryQuote('delivery', 0.8).totalFeeInr, 20);
    assert.equal(calculateDeliveryQuote('delivery', 2.0).totalFeeInr, 20);
    assert.equal(calculateDeliveryQuote('delivery', 2.0).requiresStoreConfirmation, false);
  });

  it('flags confirmation beyond 2 km when extra rate is unconfigured, and calculates when configured', () => {
    const pending = calculateDeliveryQuote('delivery', 4.3, DEFAULT_DELIVERY_CONFIG);
    assert.equal(pending.baseFeeInr, 20);
    assert.equal(pending.totalFeeInr, null);
    assert.equal(pending.requiresStoreConfirmation, true);

    const configured = calculateDeliveryQuote('delivery', 4.3, {
      ...DEFAULT_DELIVERY_CONFIG,
      extraRatePerKmInr: 10,
    });
    // 4.3 - 2 = 2.3 -> ceil(2.3) = 3 extra km * ₹10 = ₹30 + ₹20 base = ₹50
    assert.equal(configured.extraFeeInr, 30);
    assert.equal(configured.totalFeeInr, 50);
    assert.equal(configured.requiresStoreConfirmation, false);
  });
});
