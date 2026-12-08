import { useState } from 'react';
import { Check, Minus, Plus, ShoppingBag } from 'lucide-react';
import type { HomepageFeaturedProductSpec } from '../../data/featuredProducts';
import { calculateValidDiscount, formatINR, type PdfProduct } from '../../utils/auditLogic';

interface FeaturedPhotoProductCardProps {
  spec: HomepageFeaturedProductSpec;
  product: PdfProduct;
  inCartQty: number;
  onAdd: (product: PdfProduct, qty: number, sourceRect?: DOMRect) => void;
  onIncrement: (productId: number) => void;
  onDecrement: (productId: number) => void;
  onSelectProduct?: (rect: DOMRect) => void;
  compact?: boolean;
  mobileLayout?: boolean;
}

/**
 * Homepage Featured Product Card with Authentic Product Photograph.
 * - Used EXCLUSIVELY for the 7 supplied products from daily_use_products.pdf on the Homepage.
 * - Displays each extracted PDF product photo strictly at or below native resolution
 *   (object-contain, never upscaled/stretched) inside a clean white studio stage.
 * - Preserves exact supplied MRP and Selling Price without alteration.
 * - On mobile viewports, renders a compact horizontal card so all 7 products align evenly
 *   without tall empty space or cramped 2-column wrapping.
 */
export function FeaturedPhotoProductCard({
  spec,
  product,
  inCartQty,
  onAdd,
  onIncrement,
  onDecrement,
  onSelectProduct,
  compact = false,
  mobileLayout = false,
}: FeaturedPhotoProductCardProps) {
  const [draftQty, setDraftQty] = useState(1);
  const [imgError, setImgError] = useState(false);

  const validDiscount = calculateValidDiscount(spec.mrp, spec.salePrice);

  if (mobileLayout) {
    return (
      <article
        data-testid="featured-photo-product-card"
        data-product-id={spec.productId}
        data-mobile-card="compact-horizontal"
        onClick={(e) => {
          if ((e.target as HTMLElement).closest('button')) return;
          onSelectProduct?.(e.currentTarget.getBoundingClientRect());
        }}
        className="group flex cursor-pointer items-center gap-3 rounded-xl border border-neutral-200 bg-white p-2.5 transition hover:border-[#C62832]/40 dark:border-neutral-800 dark:bg-[#1A1A1D]"
      >
        {/* Crisp Proportioned Photo Thumbnail (Fixed Square Studio Stage) */}
        <div className="relative flex h-[88px] w-[88px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-neutral-100 bg-white p-1.5 dark:border-neutral-800">
          {validDiscount !== null && (
            <span className="tabular-nums absolute top-1 left-1 rounded bg-[#C62832] px-1 py-0.5 text-[9px] font-bold leading-none text-white">
              {validDiscount}% OFF
            </span>
          )}
          {imgError ? (
            <div className="px-1 text-center text-[10px] font-medium text-neutral-400">
              No photo
            </div>
          ) : (
            <img
              src={spec.imageUrl}
              alt={spec.imageAlt}
              width={spec.nativeWidth}
              height={spec.nativeHeight}
              loading="lazy"
              onError={() => setImgError(true)}
              style={{
                maxWidth: `${Math.min(spec.nativeWidth, 74)}px`,
                maxHeight: `${Math.min(spec.nativeHeight, 74)}px`,
              }}
              className="h-auto w-auto object-contain"
            />
          )}
        </div>

        {/* Structured Details + Comfortably Tappable Action Row */}
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-1.5">
          <div>
            <div className="flex items-center justify-between gap-1.5 text-[10px] leading-tight">
              <span className="truncate font-semibold uppercase tracking-wide text-[#C62832] dark:text-[#FCA5A5]">
                {spec.brand}
              </span>
              <span className="shrink-0 font-medium text-neutral-500 dark:text-neutral-400">
                {spec.packSize}
              </span>
            </div>

            <h3 className="mt-0.5 line-clamp-1 text-[13px] font-bold leading-snug text-[#202020] dark:text-white">
              {spec.displayName}
            </h3>

            <div className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
              <span className="tabular-nums text-sm font-bold text-[#202020] dark:text-white">
                {formatINR(spec.salePrice)}
              </span>
              {validDiscount !== null ? (
                <>
                  <span className="tabular-nums text-[11px] text-neutral-400 line-through">
                    {formatINR(spec.mrp)}
                  </span>
                  <span className="tabular-nums text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                    Save {formatINR(spec.mrp - spec.salePrice)}
                  </span>
                </>
              ) : (
                <span className="tabular-nums text-[11px] text-neutral-500 dark:text-neutral-400">
                  MRP {formatINR(spec.mrp)}
                </span>
              )}
            </div>
          </div>

          {/* Tappable Action Bar (>= 40px height) */}
          <div className="flex items-center gap-1.5 pt-0.5">
            {inCartQty > 0 ? (
              <>
                <div className="inline-flex h-9 items-center rounded-lg border border-[#C62832] bg-[#C62832]/5 dark:bg-[#C62832]/15">
                  <button
                    type="button"
                    aria-label={`Decrease quantity of ${spec.displayName}`}
                    onClick={() => onDecrement(product.id)}
                    className="flex h-9 w-9 items-center justify-center rounded-l-md text-[#C62832] transition hover:bg-[#C62832] hover:text-white"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="tabular-nums min-w-[1.75rem] text-center text-xs font-bold text-[#202020] dark:text-white">
                    {inCartQty}
                  </span>
                  <button
                    type="button"
                    aria-label={`Increase quantity of ${spec.displayName}`}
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
              </>
            ) : (
              <>
                <div className="inline-flex h-9 items-center rounded-lg border border-neutral-200 bg-neutral-50 dark:border-neutral-700 dark:bg-[#121214]">
                  <button
                    type="button"
                    aria-label={`Decrease draft quantity for ${spec.displayName}`}
                    onClick={() => setDraftQty((q) => Math.max(1, q - 1))}
                    className="flex h-9 w-8 items-center justify-center text-neutral-600 hover:text-[#202020] dark:text-neutral-300 dark:hover:text-white"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="tabular-nums w-5 text-center text-xs font-semibold text-[#202020] dark:text-white">
                    {draftQty}
                  </span>
                  <button
                    type="button"
                    aria-label={`Increase draft quantity for ${spec.displayName}`}
                    onClick={() => setDraftQty((q) => q + 1)}
                    className="flex h-9 w-8 items-center justify-center text-neutral-600 hover:text-[#202020] dark:text-neutral-300 dark:hover:text-white"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
                <button
                  type="button"
                  aria-label={`Add ${spec.displayName} to Cart`}
                  onClick={(e) => {
                    onAdd(product, draftQty, e.currentTarget.getBoundingClientRect());
                    setDraftQty(1);
                  }}
                  className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#C62832] px-2.5 text-xs font-semibold text-white transition hover:bg-[#A51E27] whitespace-nowrap"
                >
                  <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
                  <span>Add to Cart</span>
                </button>
              </>
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      data-testid="featured-photo-product-card"
      data-product-id={spec.productId}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        onSelectProduct?.(e.currentTarget.getBoundingClientRect());
      }}
      className={`group flex cursor-pointer flex-col justify-between rounded-xl border border-neutral-200 bg-white transition hover:border-[#C62832]/40 hover:shadow-sm dark:border-neutral-800 dark:bg-[#1A1A1D] dark:hover:border-[#C62832]/50 ${
        compact ? 'p-3' : 'p-4'
      }`}
    >
      <div>
        {/* Authentic Product Photograph Stage (Pure white backing, strictly native crisp sizing) */}
        <div
          className={`relative mb-3 flex items-center justify-center overflow-hidden rounded-lg border border-neutral-100 bg-white p-2.5 dark:border-neutral-800 ${
            compact ? 'h-28' : 'h-36'
          }`}
        >
          {validDiscount !== null && (
            <span className="tabular-nums absolute top-2 left-2 rounded bg-[#C62832] px-1.5 py-0.5 text-[10px] font-bold text-white">
              {validDiscount}% OFF
            </span>
          )}
          {imgError ? (
            <div className="px-3 text-center text-[11px] font-medium text-neutral-400">
              Product photo unavailable
            </div>
          ) : (
            <img
              src={spec.imageUrl}
              alt={spec.imageAlt}
              width={spec.nativeWidth}
              height={spec.nativeHeight}
              loading="lazy"
              onError={() => setImgError(true)}
              style={{
                maxWidth: `${Math.min(spec.nativeWidth, compact ? 115 : 155)}px`,
                maxHeight: `${Math.min(spec.nativeHeight, compact ? 96 : 124)}px`,
              }}
              className="h-auto w-auto object-contain transition-transform duration-300 group-hover:scale-[1.03]"
            />
          )}
        </div>

        {/* Brand & Pack Size Metadata */}
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="truncate font-semibold uppercase tracking-wide text-[#C62832] dark:text-[#FCA5A5]">
            {spec.brand}
          </span>
          <span className="shrink-0 font-medium text-neutral-500 dark:text-neutral-400">
            {spec.packSize}
          </span>
        </div>

        {/* Product Name */}
        <h3
          className={`mt-1 line-clamp-2 font-bold leading-snug text-[#202020] dark:text-white ${
            compact ? 'min-h-[2.2rem] text-xs' : 'min-h-[2.5rem] text-sm'
          }`}
        >
          {spec.displayName}
        </h3>

        {/* Exact Supplied Pricing */}
        <div className="mt-2 space-y-0.5">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="tabular-nums text-base font-bold text-[#202020] dark:text-white">
              {formatINR(spec.salePrice)}
            </span>
            {validDiscount !== null ? (
              <span className="tabular-nums text-xs text-neutral-400 line-through">
                MRP {formatINR(spec.mrp)}
              </span>
            ) : (
              <span className="tabular-nums text-xs text-neutral-500 dark:text-neutral-400">
                MRP {formatINR(spec.mrp)}
              </span>
            )}
          </div>
          {validDiscount !== null && (
            <div className="tabular-nums text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
              Save {formatINR(spec.mrp - spec.salePrice)} ({validDiscount}% off)
            </div>
          )}
        </div>
      </div>

      {/* Quantity Selector & Add to Cart Controls */}
      <div className="mt-3.5 border-t border-neutral-100 pt-3 dark:border-neutral-800">
        {inCartQty > 0 ? (
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center rounded-lg border border-[#C62832] bg-[#C62832]/5 dark:bg-[#C62832]/15">
              <button
                type="button"
                aria-label={`Decrease quantity of ${spec.displayName}`}
                onClick={() => onDecrement(product.id)}
                className="flex h-8 w-8 items-center justify-center rounded-l-md text-[#C62832] transition hover:bg-[#C62832] hover:text-white"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="tabular-nums min-w-[2rem] text-center text-xs font-bold text-[#202020] dark:text-white">
                {inCartQty}
              </span>
              <button
                type="button"
                aria-label={`Increase quantity of ${spec.displayName}`}
                onClick={() => onIncrement(product.id)}
                className="flex h-8 w-8 items-center justify-center rounded-r-md text-[#C62832] transition hover:bg-[#C62832] hover:text-white"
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
                aria-label={`Decrease draft quantity for ${spec.displayName}`}
                onClick={() => setDraftQty((q) => Math.max(1, q - 1))}
                className="flex h-8 w-7 items-center justify-center text-neutral-600 hover:text-[#202020] dark:text-neutral-300 dark:hover:text-white"
              >
                <Minus className="h-3 w-3" />
              </button>
              <span className="tabular-nums w-6 text-center text-xs font-semibold text-[#202020] dark:text-white">
                {draftQty}
              </span>
              <button
                type="button"
                aria-label={`Increase draft quantity for ${spec.displayName}`}
                onClick={() => setDraftQty((q) => q + 1)}
                className="flex h-8 w-7 items-center justify-center text-neutral-600 hover:text-[#202020] dark:text-neutral-300 dark:hover:text-white"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>
            <button
              type="button"
              aria-label={`Add ${spec.displayName} to Cart`}
              onClick={(e) => {
                onAdd(product, draftQty, e.currentTarget.getBoundingClientRect());
                setDraftQty(1);
              }}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#C62832] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#A51E27]"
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
