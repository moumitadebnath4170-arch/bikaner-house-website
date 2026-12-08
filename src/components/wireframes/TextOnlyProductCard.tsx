import { useState } from 'react';
import { AlertCircle, Check, Minus, Plus, ShoppingBag } from 'lucide-react';
import {
  calculateValidDiscount,
  formatINR,
  hasBlockingAnomaly,
  parsePackSize,
  type PdfProduct,
} from '../../utils/auditLogic';

interface TextOnlyProductCardProps {
  product: PdfProduct;
  inCartQty: number;
  onAdd: (product: PdfProduct, qty: number, sourceRect?: DOMRect) => void;
  onIncrement: (productId: number) => void;
  onDecrement: (productId: number) => void;
  onSelectProduct?: (rect: DOMRect) => void;
  compact?: boolean;
  mobileListLayout?: boolean;
}

function inferBrandFromName(name: string): string {
  const cleaned = name.trim().replace(/^[^A-Za-z0-9]+/, '');
  const tokens = cleaned.split(/\s+/);
  if (tokens.length === 0) return 'Bikaner House';
  const first = tokens[0];
  const twoWordBrands = new Set(['TATA', 'AMUL', 'RED', 'ROYAL', 'MOTHER', 'REAL', 'GOOD', 'SUNFEAST', 'SURF', 'HEAD', 'POND', 'DOVE', 'LIFEBUOY', 'PARLE', 'BIKAJI', 'HALDIRAM', 'BRITANNIA', 'CADBURY', 'NESTLE', 'MAGGI', 'COLGATE', 'DETTOL', 'DABUR', 'KISSAN', 'FORTUNE', 'AASHIRVAAD', 'MDH', 'EVEREST', 'HORLICKS', 'BOURNVITA', 'LAYS', 'KURKURE', 'BINGO', 'OREO']);
  const upperFirst = first.toUpperCase().replace(/[^A-Z]/g, '');
  if (upperFirst === 'TATA' && tokens[1] && /^(TEA|SALT|SAMPANN|COFFEE)$/i.test(tokens[1])) {
    return `${first} ${tokens[1]}`;
  }
  if (upperFirst === 'SURF' && tokens[1] && /^EXCEL$/i.test(tokens[1])) {
    return 'Surf Excel';
  }
  if (upperFirst === 'RED' && tokens[1] && /^LABEL$/i.test(tokens[1])) {
    return 'Red Label';
  }
  if (twoWordBrands.has(upperFirst) || first.length >= 3) {
    return first.length <= 16 ? first : first.slice(0, 16);
  }
  return tokens.slice(0, 2).join(' ').slice(0, 18);
}

/**
 * STRICT TEXT-ONLY PRODUCT CARD (Zero product images, zero fabricated photos).
 * Displays brand, verbatim PDF product name, pack size, MRP, selling price,
 * valid calculated discount (only when 0 < salePrice < MRP), availability,
 * quantity selector, and Add to Cart control.
 */
export function TextOnlyProductCard({
  product,
  inCartQty,
  onAdd,
  onIncrement,
  onDecrement,
  onSelectProduct,
  compact = false,
  mobileListLayout = false,
}: TextOnlyProductCardProps) {
  const [draftQty, setDraftQty] = useState(1);
  const brand = inferBrandFromName(product.name);
  const packSize = parsePackSize(product.name);
  const validDiscount = calculateValidDiscount(product.mrp, product.salePrice);
  const blocked = hasBlockingAnomaly(product.flags);
  const isGstSuspect = product.flags.includes('GST_EXCLUSIVE_SUSPECT');

  if (mobileListLayout) {
    return (
      <article
        data-testid="text-only-product-card"
        data-mobile-list-row="true"
        onClick={(e) => {
          if ((e.target as HTMLElement).closest('button')) return;
          onSelectProduct?.(e.currentTarget.getBoundingClientRect());
        }}
        className="flex cursor-pointer items-center justify-between gap-2.5 rounded-xl border border-neutral-200 bg-white px-3 py-2.5 transition hover:border-neutral-300 dark:border-neutral-800 dark:bg-[#1A1A1D]"
      >
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-center gap-1.5 text-[10px] leading-tight">
            <span className="truncate font-semibold uppercase tracking-wide text-[#C62832] dark:text-[#FCA5A5]">
              {brand}
            </span>
            {packSize && (
              <span className="shrink-0 text-neutral-500 dark:text-neutral-400">· {packSize}</span>
            )}
            <span className="text-neutral-300 dark:text-neutral-700">·</span>
            {blocked ? (
              <span className="shrink-0 font-semibold text-[#C62832] dark:text-[#F87171]">
                Review
              </span>
            ) : (
              <span className="shrink-0 font-medium text-emerald-700 dark:text-emerald-400">
                In Stock
              </span>
            )}
          </div>

          <h3
            className="line-clamp-2 text-[13px] font-semibold leading-snug text-[#202020] dark:text-white"
            title={product.name}
          >
            {product.name}
          </h3>

          {blocked ? (
            <div className="text-[10px] font-medium text-[#C62832] dark:text-[#F87171]">
              Price flagged (MRP {formatINR(product.mrp)} / Sale {formatINR(product.salePrice)})
            </div>
          ) : (
            <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 pt-0.5">
              <span className="tabular-nums text-sm font-bold text-[#202020] dark:text-white">
                {formatINR(product.salePrice)}
              </span>
              {validDiscount !== null ? (
                <>
                  <span className="tabular-nums text-[11px] text-neutral-400 line-through">
                    {formatINR(product.mrp)}
                  </span>
                  <span className="tabular-nums text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                    {validDiscount}% OFF
                  </span>
                </>
              ) : (
                <span className="tabular-nums text-[11px] text-neutral-500 dark:text-neutral-400">
                  MRP {formatINR(product.mrp)}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Right Action Control (Compact & Comfortably Tappable) */}
        <div className="shrink-0">
          {blocked ? (
            <button
              type="button"
              disabled
              className="h-9 cursor-not-allowed rounded-lg border border-neutral-200 bg-neutral-100 px-2.5 text-[11px] font-semibold text-neutral-400 dark:border-neutral-800 dark:bg-neutral-900"
            >
              Held
            </button>
          ) : inCartQty > 0 ? (
            <div className="inline-flex h-10 items-center rounded-lg border border-[#C62832] bg-[#C62832]/5 dark:bg-[#C62832]/15">
              <button
                type="button"
                aria-label={`Decrease quantity of ${product.name}`}
                onClick={() => onDecrement(product.id)}
                className="flex h-10 w-8 items-center justify-center rounded-l-md text-[#C62832] transition hover:bg-[#C62832] hover:text-white"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="tabular-nums min-w-[1.5rem] text-center text-xs font-bold text-[#202020] dark:text-white">
                {inCartQty}
              </span>
              <button
                type="button"
                aria-label={`Increase quantity of ${product.name}`}
                onClick={() => onIncrement(product.id)}
                className="flex h-10 w-8 items-center justify-center rounded-r-md text-[#C62832] transition hover:bg-[#C62832] hover:text-white"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              aria-label={`Add ${product.name} to Cart`}
              onClick={(e) => onAdd(product, 1, e.currentTarget.getBoundingClientRect())}
              className="inline-flex h-10 min-w-[80px] items-center justify-center gap-1 rounded-lg bg-[#C62832] px-3 text-xs font-semibold text-white transition hover:bg-[#A51E27] whitespace-nowrap"
            >
              <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
              <span>Add</span>
            </button>
          )}
        </div>
      </article>
    );
  }

  return (
    <article
      data-testid="text-only-product-card"
      onClick={(e) => {
        // React playfully when clicking the card (ignore direct button clicks so Add-to-Cart handles its own fly-in)
        if ((e.target as HTMLElement).closest('button')) return;
        onSelectProduct?.(e.currentTarget.getBoundingClientRect());
      }}
      className={`flex cursor-pointer flex-col justify-between rounded-xl border border-neutral-200 bg-white transition hover:border-neutral-300 hover:shadow-sm dark:border-neutral-800 dark:bg-[#1A1A1D] dark:hover:border-neutral-700 ${
        compact ? 'p-3' : 'p-3.5 sm:p-4'
      }`}
    >
      <div className="space-y-1.5">
        {/* Top Metadata Line: Brand · Pack Size + Stock Status (strictly zero images) */}
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="truncate font-semibold uppercase tracking-wide text-[#C62832] dark:text-[#FCA5A5]">
            {brand}
            {packSize ? (
              <span className="ml-1.5 font-medium normal-case tracking-normal text-neutral-500 dark:text-neutral-400">
                · {packSize}
              </span>
            ) : null}
          </span>
          {blocked ? (
            <span className="shrink-0 font-semibold text-[#C62832] dark:text-[#F87171]">
              Audit Review
            </span>
          ) : (
            <span className="shrink-0 font-medium text-emerald-700 dark:text-emerald-400">
              In Stock
            </span>
          )}
        </div>

        {/* Product Name (Verbatim PDF) */}
        <h3
          className={`line-clamp-2 font-semibold leading-snug text-[#202020] dark:text-white ${
            compact ? 'min-h-[2.2rem] text-xs' : 'min-h-[2.45rem] text-sm'
          }`}
          title={product.name}
        >
          {product.name}
        </h3>

        <div className="truncate text-[10px] text-neutral-500 dark:text-neutral-400">
          {product.category}
        </div>

        {/* Pricing Block */}
        <div className="pt-0.5">
          {blocked ? (
            <div className="flex items-start gap-1.5 rounded-md bg-red-50 p-2 text-[11px] text-[#C62832] dark:bg-red-950/30 dark:text-[#F87171]">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                PDF Price Flagged (MRP {formatINR(product.mrp)} / Sale {formatINR(product.salePrice)})
              </span>
            </div>
          ) : (
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="tabular-nums text-base font-bold text-[#202020] dark:text-white">
                  {formatINR(product.salePrice)}
                </span>
                {validDiscount !== null && (
                  <>
                    <span className="tabular-nums text-xs text-neutral-400 line-through">
                      MRP {formatINR(product.mrp)}
                    </span>
                    <span className="tabular-nums text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      {validDiscount}% OFF
                    </span>
                  </>
                )}
              </div>
              {validDiscount === null && (
                <div className="tabular-nums text-[11px] text-neutral-500 dark:text-neutral-400">
                  MRP {formatINR(product.mrp)} · Store Price
                </div>
              )}
              {isGstSuspect && (
                <div className="text-[10px] font-medium text-amber-700 dark:text-amber-400">
                  Note: GST-exclusive pricing review pending
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Quantity & Add to Cart Controls */}
      <div className="mt-3 border-t border-neutral-100 pt-2.5 dark:border-neutral-800">
        {blocked ? (
          <button
            type="button"
            disabled
            className="min-h-[38px] w-full cursor-not-allowed rounded-lg border border-neutral-200 bg-neutral-100 py-1.5 text-xs font-semibold text-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-500"
          >
            Held Pending Price Check
          </button>
        ) : inCartQty > 0 ? (
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center rounded-lg border border-[#C62832] bg-[#C62832]/5 dark:bg-[#C62832]/15">
              <button
                type="button"
                aria-label={`Decrease quantity of ${product.name}`}
                onClick={() => onDecrement(product.id)}
                className="flex h-9 w-9 items-center justify-center rounded-l-md text-[#C62832] transition hover:bg-[#C62832] hover:text-white"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="tabular-nums min-w-[2rem] text-center text-xs font-bold text-[#202020] dark:text-white">
                {inCartQty}
              </span>
              <button
                type="button"
                aria-label={`Increase quantity of ${product.name}`}
                onClick={() => onIncrement(product.id)}
                className="flex h-9 w-9 items-center justify-center rounded-r-md text-[#C62832] transition hover:bg-[#C62832] hover:text-white"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
              <Check className="h-3.5 w-3.5" />
              In Bag
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center rounded-lg border border-neutral-200 bg-neutral-50 dark:border-neutral-700 dark:bg-[#121214]">
              <button
                type="button"
                aria-label={`Decrease draft quantity for ${product.name}`}
                onClick={() => setDraftQty((q) => Math.max(1, q - 1))}
                className="flex h-9 w-8 items-center justify-center text-neutral-600 hover:text-[#202020] dark:text-neutral-300 dark:hover:text-white"
              >
                <Minus className="h-3 w-3" />
              </button>
              <span className="tabular-nums w-6 text-center text-xs font-semibold text-[#202020] dark:text-white">
                {draftQty}
              </span>
              <button
                type="button"
                aria-label={`Increase draft quantity for ${product.name}`}
                onClick={() => setDraftQty((q) => q + 1)}
                className="flex h-9 w-8 items-center justify-center text-neutral-600 hover:text-[#202020] dark:text-neutral-300 dark:hover:text-white"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>
            <button
              type="button"
              aria-label={`Add ${product.name} to Cart`}
              onClick={(e) => {
                onAdd(product, draftQty, e.currentTarget.getBoundingClientRect());
                setDraftQty(1);
              }}
              className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#C62832] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#A51E27]"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Add to Cart
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
