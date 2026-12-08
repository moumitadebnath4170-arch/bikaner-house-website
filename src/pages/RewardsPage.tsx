import { useState } from 'react';
import { ArrowRight, Award, Calculator, CalendarClock, Info, ShoppingBag } from 'lucide-react';
import { calculateEarnedRewardPoints } from '../utils/rewardsDeliveryLogic';
import { formatINR } from '../utils/auditLogic';
import type { SitePageId } from '../utils/siteRouter';

interface RewardsPageProps {
  onNavigate: (page: Exclude<SitePageId, 'not-found'>) => void;
}

const EXAMPLE_PURCHASES = [100, 101, 150, 200, 300, 500];

export function RewardsPage({ onNavigate }: RewardsPageProps) {
  const [sampleAmount, setSampleAmount] = useState<string>('300');
  const numericAmount = Math.max(0, Number(sampleAmount) || 0);
  const estimatedPoints = calculateEarnedRewardPoints(numericAmount);

  return (
    <div
      data-testid="rewards-page"
      className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 sm:py-12 lg:px-8"
    >
      {/* Hero Header */}
      <section className="rounded-2xl border border-[#BD2938]/20 bg-gradient-to-br from-[#FFF6F6] via-white to-[#FFF8F6] p-6 dark:border-[#BD2938]/30 dark:from-[#241215] dark:via-[#17171A] dark:to-[#1C1214] sm:p-8">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#BD2938] dark:text-[#F87171]">
          <Award className="h-4 w-4" />
          Bikaner Rewards Programme
        </div>
        <h1 className="font-display mt-2 text-2xl font-extrabold text-[#171717] dark:text-white sm:text-3xl">
          Earn Points Every Time You Shop Above ₹100
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
          Shop everyday groceries at Bikaner House and earn reward points automatically on eligible
          purchases. There is no separate expiry for the overall programme — it remains ongoing.
        </p>
      </section>

      {/* Confirmed Programme Rules */}
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-[#17171A]">
          <ShoppingBag className="mb-2.5 h-5 w-5 text-[#BD2938]" />
          <h2 className="text-sm font-bold text-[#171717] dark:text-white">
            Qualifying Purchase
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
            Eligible product purchase amount must be strictly greater than{' '}
            <strong className="text-[#171717] dark:text-white">₹100</strong> (post-discount,
            excluding delivery charges).
          </p>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-[#17171A]">
          <Calculator className="mb-2.5 h-5 w-5 text-[#BD2938]" />
          <h2 className="text-sm font-bold text-[#171717] dark:text-white">
            Earning Formula
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
            Earn <strong className="text-[#171717] dark:text-white">1 point per ₹50</strong> spent,
            calculated as{' '}
            <code className="rounded bg-neutral-100 px-1 py-0.5 text-[11px] dark:bg-neutral-800">
              FLOOR(eligible amount / 50)
            </code>
            . Example: ₹300 = 6 points.
          </p>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-[#17171A]">
          <CalendarClock className="mb-2.5 h-5 w-5 text-[#BD2938]" />
          <h2 className="text-sm font-bold text-[#171717] dark:text-white">
            3-Month Point Validity
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
            Each credited point remains valid for{' '}
            <strong className="text-[#171717] dark:text-white">3 calendar months</strong> from its
            credit date.
          </p>
        </div>
      </section>

      {/* Interactive Points Estimator */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-[#17171A]">
        <h2 className="font-display text-lg font-bold text-[#171717] dark:text-white">
          Reward Points Estimator
        </h2>
        <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
          Enter an eligible product subtotal (excluding delivery charge) to check points earned.
        </p>

        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label
              htmlFor="rewards-amount-input"
              className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300"
            >
              Eligible Product Purchase (₹)
            </label>
            <input
              id="rewards-amount-input"
              type="number"
              min="0"
              step="10"
              value={sampleAmount}
              onChange={(e) => setSampleAmount(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3.5 py-2.5 text-sm font-semibold text-[#171717] focus:border-[#BD2938] focus:bg-white focus:outline-none dark:border-neutral-700 dark:bg-[#121215] dark:text-white"
            />
          </div>
          <div className="rounded-xl border border-[#BD2938]/25 bg-[#FFF6F6] px-5 py-3 text-center dark:border-[#BD2938]/40 dark:bg-[#231215] sm:min-w-[200px]">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
              Points Earned
            </div>
            <div
              data-testid="rewards-estimated-points"
              className="font-display mt-0.5 text-2xl font-extrabold tabular-nums text-[#BD2938] dark:text-[#F87171]"
            >
              {estimatedPoints} {estimatedPoints === 1 ? 'pt' : 'pts'}
            </div>
          </div>
        </div>

        {/* Reference Table */}
        <div className="mt-6 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-neutral-200 text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
                <th className="py-2 pr-4 font-semibold">Eligible Product Subtotal</th>
                <th className="py-2 pr-4 font-semibold">Qualifies (&gt; ₹100)?</th>
                <th className="py-2 font-semibold">Points Credited</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
              {EXAMPLE_PURCHASES.map((amt) => {
                const pts = calculateEarnedRewardPoints(amt);
                return (
                  <tr key={amt}>
                    <td className="py-2 pr-4 font-semibold tabular-nums text-[#171717] dark:text-white">
                      {formatINR(amt)}
                    </td>
                    <td className="py-2 pr-4 text-neutral-600 dark:text-neutral-300">
                      {amt > 100 ? 'Yes' : 'No (must exceed ₹100)'}
                    </td>
                    <td className="py-2 font-bold tabular-nums text-[#BD2938] dark:text-[#F87171]">
                      {pts} {pts === 1 ? 'point' : 'points'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Transparent Notice on Redemption Rate */}
      <section className="flex flex-col justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50/80 p-5 dark:border-amber-900/50 dark:bg-amber-950/25 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400" />
          <div className="space-y-1 text-xs">
            <h3 className="font-bold text-amber-950 dark:text-amber-200">
              Points Redemption Conversion Details — Pending Final Store Configuration
            </h3>
            <p className="leading-relaxed text-amber-900/90 dark:text-amber-200/85">
              Exact point-to-rupee redemption conversion values, minimum redemption thresholds, and
              customer wallet balances will be activated once Bikaner House enables customer
              accounts and backend rewards tracking.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('products')}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#BD2938] px-4 py-2 text-xs font-bold text-white hover:bg-[#9D1F2C]"
        >
          Start Shopping
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </section>
    </div>
  );
}
