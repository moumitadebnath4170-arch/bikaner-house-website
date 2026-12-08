import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileWarning,
  Filter,
  Plus,
  Search,
  ShieldAlert,
} from 'lucide-react';
import auditSummary from '../data/auditSummary.json';
import {
  ASSETS,
  BRAND_SWATCHES,
  BUSINESS_INFO,
  PENDING_DECISIONS,
} from '../data/businessConfig';
import {
  buildGoogleImageSearchUrl,
  calculateValidDiscount,
  filterAndSortProducts,
  FLAG_METADATA,
  formatINR,
  hasBlockingAnomaly,
  type AuditFlag,
  type PdfProduct,
  type ProductSortOption,
} from '../utils/auditLogic';

interface Phase1AuditViewProps {
  products: readonly PdfProduct[];
  onAddToCart: (product: PdfProduct, sourceRect?: DOMRect) => void;
  onGoToWireframes: () => void;
}

const ROWS_PER_PAGE = 50;

export function Phase1AuditView({
  products,
  onAddToCart,
  onGoToWireframes,
}: Phase1AuditViewProps) {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedFlag, setSelectedFlag] = useState<AuditFlag | 'ALL' | 'CLEAN_ONLY' | 'ANY_FLAG'>('ALL');
  const [sortBy, setSortBy] = useState<ProductSortOption>('relevance');
  const [page, setPage] = useState(1);

  const filteredProducts = useMemo(
    () =>
      filterAndSortProducts(products, {
        query,
        category: selectedCategory,
        flag: selectedFlag,
        sortBy,
      }),
    [products, query, selectedCategory, selectedFlag, sortBy]
  );

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / ROWS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pageRows = useMemo(() => {
    const start = (safePage - 1) * ROWS_PER_PAGE;
    return filteredProducts.slice(start, start + ROWS_PER_PAGE);
  }, [filteredProducts, safePage]);

  const jumpToAuditFilter = (
    flagFilter: AuditFlag | 'ALL' | 'CLEAN_ONLY' | 'ANY_FLAG',
    categoryFilter = 'ALL'
  ) => {
    setSelectedFlag(flagFilter);
    setSelectedCategory(categoryFilter);
    setQuery('');
    setPage(1);
    document.getElementById('audit-explorer')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const maxCategoryCount = Math.max(...auditSummary.categories.map((c) => c.count));

  const kpiCards: Array<{
    label: string;
    value: number;
    subtext: string;
    tone: 'neutral' | 'good' | 'warn' | 'critical';
    filterFlag: AuditFlag | 'ALL' | 'CLEAN_ONLY' | 'ANY_FLAG';
  }> = [
    {
      label: 'Total Extracted PDF Rows',
      value: auditSummary.totalRows,
      subtext: `Across ${auditSummary.totalPages} pages · 100% parsed`,
      tone: 'neutral',
      filterFlag: 'ALL',
    },
    {
      label: 'Clean / Non-Blocking Rows',
      value: auditSummary.cleanSellable,
      subtext: `${auditSummary.validDiscounted.toLocaleString('en-IN')} discounted · ${auditSummary.zeroDiscount.toLocaleString('en-IN')} at MRP`,
      tone: 'good',
      filterFlag: 'CLEAN_ONLY',
    },
    {
      label: 'GST-Exclusive Suspects',
      value: auditSummary.flagCounts.GST_EXCLUSIVE_SUSPECT,
      subtext: 'Exact 4.8% / 10.7% / 15.3% GST divisors',
      tone: 'warn',
      filterFlag: 'GST_EXCLUSIVE_SUSPECT',
    },
    {
      label: 'Sale Price Exceeds MRP',
      value: auditSummary.flagCounts.SALE_EXCEEDS_MRP,
      subtext: 'Negative PDF discount · Blocking review',
      tone: 'critical',
      filterFlag: 'SALE_EXCEEDS_MRP',
    },
    {
      label: 'Extreme Discount (>50%)',
      value: auditSummary.flagCounts.EXTREME_DISCOUNT_GT_50,
      subtext: 'Likely box-MRP vs single-piece mismatch',
      tone: 'warn',
      filterFlag: 'EXTREME_DISCOUNT_GT_50',
    },
    {
      label: 'Not For Sale / Bulk Rows',
      value: auditSummary.flagCounts.NOT_FOR_SALE,
      subtext: 'Marked "(Not For Sale)" in PDF',
      tone: 'critical',
      filterFlag: 'NOT_FOR_SALE',
    },
    {
      label: 'Near-Duplicate Rows',
      value: auditSummary.flagCounts.NEAR_DUPLICATE,
      subtext: `${auditSummary.nearDuplicateGroupCount} groups + ${auditSummary.exactDuplicateGroupCount} exact dup groups`,
      tone: 'warn',
      filterFlag: 'NEAR_DUPLICATE',
    },
    {
      label: 'Zero-Sale / Digit-Shift / IDs',
      value:
        auditSummary.flagCounts.ZERO_OR_MISSING_SALE +
        auditSummary.flagCounts.PDF_DIGIT_SHIFT_GLITCH +
        auditSummary.flagCounts.ZERO_OR_MISSING_MRP +
        auditSummary.flagCounts.BARCODE_ONLY_NAME,
      subtext: '7 "Item" ₹0 · 6 m18l glitches · 1 ₹0 MRP · 1 barcode',
      tone: 'critical',
      filterFlag: 'ANY_FLAG',
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
      {/* Phase 1 Header */}
      <section className="flex flex-col justify-between gap-6 border-b border-neutral-200 pb-7 dark:border-neutral-800 lg:flex-row lg:items-end">
        <div className="max-w-3xl space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C62832]">
            Phase 1 Deliverable · Attachment Inspection &amp; Source-of-Truth Catalogue Audit
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-[#202020] dark:text-white sm:text-4xl">
            Bikaner House Asset &amp; 3,805-Product PDF Audit
          </h1>
          <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300 sm:text-base">
            Every attached file—the official logo, 3D shopping-bag mascot, Light/Dark theme reference,
            and all <strong>3,805 rows across 61 pages</strong> of{' '}
            <span className="font-mono text-xs">{ASSETS.pdfSourceName}</span>—has been inspected
            verbatim. Zero prices, products, or policies were invented or silently altered.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onGoToWireframes}
            className="inline-flex items-center gap-2 rounded-lg bg-[#C62832] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#A51E27]"
          >
            <span>Inspect Phase 2 Wireframes</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Section 1A: Exact Attached Assets & Brand Tokens */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-bold text-[#202020] dark:text-white">
            1. Verified Attached Brand Assets
          </h2>
          <span className="text-xs text-neutral-500 dark:text-neutral-400">
            Preserved verbatim · Zero regeneration or distortion
          </span>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {/* Official Logo */}
          <article className="flex flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-[#161618]">
            <div className="flex h-52 items-center justify-center bg-white p-6">
              <img
                src={ASSETS.logo}
                alt="Official Bikaner House Logo"
                className="max-h-full max-w-full object-contain"
              />
            </div>
            <div className="flex-1 space-y-1.5 border-t border-neutral-200 p-4 dark:border-neutral-800">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#202020] dark:text-white">
                  Official Business Logo
                </h3>
                <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  Verified
                </span>
              </div>
              <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                Red BH monogram + BIKANER HOUSE wordmark + tagline. Used verbatim in header,
                footer, login, and admin brand slots with high-contrast framing in dark mode.
              </p>
            </div>
          </article>

          {/* Official Mascot */}
          <article className="flex flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-[#161618]">
            <div className="flex h-52 items-center justify-center bg-[#FDF6EE] p-3 dark:bg-[#1D1B1A]">
              <img
                src={ASSETS.mascot}
                alt="Official Bikaner House 3D Shopping-Bag Mascot"
                className="max-h-full max-w-full rounded-lg object-contain"
              />
            </div>
            <div className="flex-1 space-y-1.5 border-t border-neutral-200 p-4 dark:border-neutral-800">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#202020] dark:text-white">
                  3D Shopping-Bag Mascot
                </h3>
                <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  Verified
                </span>
              </div>
              <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                Non-human kraft shopping-bag character with expressive eyes, white gloves, red/white
                sneakers, and mini trolley. Preserved across Empty, Filling, Full, and AI Chat states.
              </p>
            </div>
          </article>

          {/* Light & Dark Theme Reference */}
          <article className="flex flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-[#161618]">
            <div className="flex h-52 items-center justify-center bg-neutral-100 p-3 dark:bg-[#111113]">
              <img
                src={ASSETS.themeReference}
                alt="Bikaner House Light and Dark Themes Concept Reference"
                className="max-h-full max-w-full rounded-md object-contain"
              />
            </div>
            <div className="flex-1 space-y-1.5 border-t border-neutral-200 p-4 dark:border-neutral-800">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#202020] dark:text-white">
                  Light &amp; Dark Theme Reference
                </h3>
                <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  Aligned
                </span>
              </div>
              <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                Guides our Phase 2 layout hierarchy: clean top search header, Empty vs. After Adding
                hero mascot, text-only product cards, Bikaner Rewards band, and red chat button.
              </p>
            </div>
          </article>
        </div>

        {/* Brand Color Swatches */}
        <div className="grid gap-3 pt-1 sm:grid-cols-2 lg:grid-cols-4">
          {BRAND_SWATCHES.map((swatch) => (
            <div
              key={swatch.hex}
              className="flex items-center gap-3 rounded-lg border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-[#161618]"
            >
              <span
                className="h-10 w-10 shrink-0 rounded-md border border-neutral-300 dark:border-neutral-700"
                style={{ backgroundColor: swatch.hex }}
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate text-xs font-bold text-[#202020] dark:text-white">
                    {swatch.name}
                  </span>
                  <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                    {swatch.hex}
                  </span>
                </div>
                <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-neutral-500 dark:text-neutral-400">
                  {swatch.role}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 1B: Executive Audit KPIs */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-bold text-[#202020] dark:text-white">
            2. Product PDF Audit Findings (3,805 Rows · 61 Pages)
          </h2>
          <span className="text-xs text-neutral-500 dark:text-neutral-400">
            Click any metric card to filter the full catalogue table below
          </span>
        </div>

        {/* High-Priority Pricing Alert */}
        <div className="rounded-xl border border-amber-300 bg-amber-50/80 p-4 dark:border-amber-800/70 dark:bg-amber-950/30">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400" />
            <div className="space-y-1 text-sm">
              <p className="font-bold text-amber-950 dark:text-amber-200">
                Critical Pricing Finding Before Phase 3 Go-Live: 1,379 GST-Exclusive Suspects + 502 Sale &gt; MRP Rows
              </p>
              <p className="text-xs leading-relaxed text-amber-900 dark:text-amber-300/90">
                <strong>1,379 rows</strong> display exact GST-divisor discounts of{' '}
                <strong>4.8%</strong> (5% GST), <strong>10.7%</strong> (12% GST), or{' '}
                <strong>15.3%</strong> (18% GST)—for example, MRP ₹10.00 / Sale ₹9.52 and MRP
                ₹100.00 / Sale ₹84.75—strongly suggesting the POS exported pre-tax taxable values
                instead of final customer prices. In addition, <strong>502 rows</strong> have Sale
                Price exceeding MRP (e.g., Aashirvaad Atta MRP ₹1 / Sale ₹55 = -5400%),{' '}
                <strong>14 rows</strong> are marked &ldquo;(Not For Sale)&rdquo;, and{' '}
                <strong>7 rows</strong> are generic &ldquo;Item&rdquo; entries priced at ₹0.00.
                None have been silently modified.
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {kpiCards.map((card) => {
            const valueTone =
              card.tone === 'critical'
                ? 'text-[#C62832] dark:text-[#F87171]'
                : card.tone === 'warn'
                  ? 'text-amber-700 dark:text-amber-400'
                  : card.tone === 'good'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-[#202020] dark:text-white';

            return (
              <button
                key={card.label}
                type="button"
                onClick={() => jumpToAuditFilter(card.filterFlag)}
                className="group flex flex-col justify-between rounded-xl border border-neutral-200 bg-white p-4 text-left transition hover:border-[#C62832]/50 hover:shadow-sm dark:border-neutral-800 dark:bg-[#161618] dark:hover:border-[#C62832]/60"
              >
                <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                  {card.label}
                </span>
                <span className={`tabular-nums mt-2 text-2xl font-bold ${valueTone}`}>
                  {card.value.toLocaleString('en-IN')}
                </span>
                <span className="mt-1.5 text-[11px] leading-snug text-neutral-500 dark:text-neutral-400">
                  {card.subtext}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 1C: Category Breakdown & Spelling/Grouping Audit */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-[#161618] lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#202020] dark:text-white">
                3. Provisional Category Distribution (11 Categories + Flagged)
              </h2>
              <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                Click any category row to inspect its real PDF products below
              </p>
            </div>
            <span className="tabular-nums text-xs font-semibold text-neutral-600 dark:text-neutral-300">
              Total: {auditSummary.totalRows.toLocaleString('en-IN')}
            </span>
          </div>

          <div className="space-y-2.5">
            {auditSummary.categories.map((cat) => {
              const pct = Math.max(2, Math.round((cat.count / maxCategoryCount) * 100));
              const isSelected = selectedCategory === cat.name;
              return (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => jumpToAuditFilter('ALL', cat.name)}
                  className={`block w-full rounded-lg px-2.5 py-1.5 text-left transition ${
                    isSelected
                      ? 'bg-[#C62832]/10 dark:bg-[#C62832]/20'
                      : 'hover:bg-neutral-100 dark:hover:bg-neutral-800/70'
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium text-[#202020] dark:text-neutral-100">
                      {cat.name}
                    </span>
                    <span className="tabular-nums font-semibold text-neutral-700 dark:text-neutral-300">
                      {cat.count.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
                    <div
                      className={`h-full rounded-full ${
                        cat.name === 'Flagged / Unidentified'
                          ? 'bg-amber-600'
                          : 'bg-[#C62832]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Data Hygiene & Naming Observations */}
        <div className="flex flex-col justify-between space-y-4 rounded-xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-[#161618] lg:col-span-5">
          <div className="space-y-4">
            <h2 className="text-base font-bold text-[#202020] dark:text-white">
              4. Structural &amp; Spelling Findings in PDF
            </h2>
            <ul className="space-y-3 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
              <li className="flex gap-2.5">
                <FileWarning className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>
                  <strong className="text-[#202020] dark:text-white">No Category Column in PDF:</strong>{' '}
                  The source file only lists Product Name, MRP, Sale Price, Discount, and Google
                  Image Search Link. Automated keyword grouping has edge cases (e.g.,{' '}
                  <em>Bingo Cream &amp; Onion</em>, <em>Aashirvaad Jeera Powder</em>,{' '}
                  <em>Bisk Farm Fresh Plum Cake</em>, <em>Bikaji Navratna Mix</em>) that should be
                  reassigned via Admin before Phase 3 launch.
                </span>
              </li>
              <li className="flex gap-2.5">
                <FileWarning className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>
                  <strong className="text-[#202020] dark:text-white">Brand Spelling Variants:</strong>{' '}
                  POS titles include inconsistent brand spellings:{' '}
                  <em>Britannia / Britania / Birtannia</em>,{' '}
                  <em>Cadbury / Cadbary / Cadberry / Cadbery</em>, <em>Lakme / Lakmi</em>,{' '}
                  <em>Sunsilk / Sunslik</em>, <em>Mamaearth / Manaearth</em>,{' '}
                  <em>Surf Excel / Sufe Excel</em>. Original titles are preserved verbatim until you
                  approve cleanup.
                </span>
              </li>
              <li className="flex gap-2.5">
                <FileWarning className="mt-0.5 h-4 w-4 shrink-0 text-[#C62832]" />
                <span>
                  <strong className="text-[#202020] dark:text-white">
                    6 PDF Digit-Shift Corruptions:
                  </strong>{' '}
                  MRP digits bled into unit text in the exported PDF (e.g.,{' '}
                  <span className="font-mono">100 m18l</span>,{' '}
                  <span className="font-mono">340 m33l</span>,{' '}
                  <span className="font-mono">250 m1l</span>). All 6 are flagged under{' '}
                  <span className="font-mono">PDF_DIGIT_SHIFT_GLITCH</span>.
                </span>
              </li>
              <li className="flex gap-2.5">
                <FileWarning className="mt-0.5 h-4 w-4 shrink-0 text-[#C62832]" />
                <span>
                  <strong className="text-[#202020] dark:text-white">
                    No Verified Product Images in PDF:
                  </strong>{' '}
                  All 3,805 links point to Google Images search result pages—not licensed or hosted
                  image assets. Catalogue listings therefore stay strictly <strong>TEXT-ONLY</strong>.
                </span>
              </li>
            </ul>
          </div>

          <div className="rounded-lg bg-neutral-100 p-3 text-xs text-neutral-700 dark:bg-neutral-900 dark:text-neutral-300">
            <strong>Exact Duplicate Groups (2):</strong> <em>Item</em> (7 rows, ₹0 sale) and{' '}
            <em>Maggi Pazzta Cheesy Tomato Twist 68.5 gm</em> (2 rows). Plus{' '}
            <strong>40 near-duplicate groups</strong> (81 rows with trailing dots/spacing
            differences).
          </div>
        </div>
      </section>

      {/* Section 1D: Interactive 3,805-Row Audit Explorer */}
      <section
        id="audit-explorer"
        className="space-y-4 rounded-xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-[#161618]"
      >
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-[#202020] dark:text-white">
              5. Complete 3,805-Row PDF Audit Explorer
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Showing{' '}
              <strong className="tabular-nums text-[#202020] dark:text-white">
                {filteredProducts.length.toLocaleString('en-IN')}
              </strong>{' '}
              of {products.length.toLocaleString('en-IN')} real PDF rows · Verbatim names &amp;
              prices
            </p>
          </div>
          {(query || selectedCategory !== 'ALL' || selectedFlag !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedCategory('ALL');
                setSelectedFlag('ALL');
                setSortBy('relevance');
                setPage(1);
              }}
              className="self-start text-xs font-semibold text-[#C62832] hover:underline sm:self-auto"
            >
              Reset all filters
            </button>
          )}
        </div>

        {/* Filter Controls */}
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search exact PDF product name, brand, pack size, or page..."
              aria-label="Search PDF product catalogue"
              className="w-full rounded-lg border border-neutral-300 bg-white py-2 pr-3 pl-9 text-sm text-[#202020] placeholder:text-neutral-400 focus:border-[#C62832] focus:outline-none dark:border-neutral-700 dark:bg-[#111113] dark:text-white"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by category"
              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-[#202020] focus:border-[#C62832] focus:outline-none dark:border-neutral-700 dark:bg-[#111113] dark:text-white"
            >
              <option value="ALL">All Categories (3,805)</option>
              {auditSummary.categories.map((cat) => (
                <option key={cat.name} value={cat.name}>
                  {cat.name} ({cat.count})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <div className="relative">
              <Filter className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
              <select
                value={selectedFlag}
                onChange={(e) => {
                  setSelectedFlag(
                    e.target.value as AuditFlag | 'ALL' | 'CLEAN_ONLY' | 'ANY_FLAG'
                  );
                  setPage(1);
                }}
                aria-label="Filter by audit flag"
                className="w-full rounded-lg border border-neutral-300 bg-white py-2 pr-2 pl-8 text-sm text-[#202020] focus:border-[#C62832] focus:outline-none dark:border-neutral-700 dark:bg-[#111113] dark:text-white"
              >
                <option value="ALL">All Statuses</option>
                <option value="CLEAN_ONLY">Clean Only (No Flags)</option>
                <option value="ANY_FLAG">Any Flagged Row</option>
                <option value="GST_EXCLUSIVE_SUSPECT">GST Suspect (1,379)</option>
                <option value="SALE_EXCEEDS_MRP">Sale &gt; MRP (502)</option>
                <option value="EXTREME_DISCOUNT_GT_50">Extreme &gt;50% (19)</option>
                <option value="NOT_FOR_SALE">Not For Sale (14)</option>
                <option value="NEAR_DUPLICATE">Near Duplicate (81)</option>
                <option value="EXACT_DUPLICATE">Exact Duplicate (9)</option>
                <option value="PDF_DIGIT_SHIFT_GLITCH">Digit-Shift Glitch (6)</option>
                <option value="ZERO_OR_MISSING_SALE">Zero Sale Price (7)</option>
                <option value="ZERO_OR_MISSING_MRP">Zero MRP (1)</option>
                <option value="BARCODE_ONLY_NAME">Barcode Only (1)</option>
              </select>
            </div>
          </div>

          <div className="md:col-span-2">
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as ProductSortOption);
                setPage(1);
              }}
              aria-label="Sort products"
              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-[#202020] focus:border-[#C62832] focus:outline-none dark:border-neutral-700 dark:bg-[#111113] dark:text-white"
            >
              <option value="relevance">Sort: PDF Order</option>
              <option value="name-asc">Name A–Z</option>
              <option value="price-asc">Price Low–High</option>
              <option value="price-desc">Price High–Low</option>
              <option value="discount-desc">Valid Discount High–Low</option>
            </select>
          </div>
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto rounded-lg border border-neutral-200 dark:border-neutral-800">
          <table className="w-full min-w-[780px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-neutral-200 bg-[#F3F3F3] text-[11px] font-semibold uppercase tracking-wider text-neutral-600 dark:border-neutral-800 dark:bg-[#1E1E22] dark:text-neutral-400">
                <th className="px-3 py-2.5">Pg / ID</th>
                <th className="px-3 py-2.5">Exact PDF Product Name</th>
                <th className="px-3 py-2.5">Provisional Category</th>
                <th className="px-3 py-2.5 text-right">MRP</th>
                <th className="px-3 py-2.5 text-right">Sale Price</th>
                <th className="px-3 py-2.5 text-right">PDF vs Valid Disc.</th>
                <th className="px-3 py-2.5">Audit Status</th>
                <th className="px-3 py-2.5 text-right">Test / Ref</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {pageRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-10 text-center text-sm text-neutral-500 dark:text-neutral-400"
                  >
                    No PDF products match your current filter criteria.
                  </td>
                </tr>
              ) : (
                pageRows.map((item) => {
                  const validDiscount = calculateValidDiscount(item.mrp, item.salePrice);
                  const blocked = hasBlockingAnomaly(item.flags);
                  return (
                    <tr
                      key={item.id}
                      className="transition hover:bg-neutral-50 dark:hover:bg-neutral-900/60"
                    >
                      <td className="tabular-nums whitespace-nowrap px-3 py-2.5 font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                        p.{item.page} · #{item.id}
                      </td>
                      <td className="max-w-[260px] px-3 py-2.5 font-medium text-[#202020] dark:text-neutral-100">
                        {item.name}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-neutral-600 dark:text-neutral-400">
                        {item.category}
                      </td>
                      <td className="tabular-nums whitespace-nowrap px-3 py-2.5 text-right text-neutral-600 dark:text-neutral-300">
                        {formatINR(item.mrp)}
                      </td>
                      <td className="tabular-nums whitespace-nowrap px-3 py-2.5 text-right font-semibold text-[#202020] dark:text-white">
                        {formatINR(item.salePrice)}
                      </td>
                      <td className="tabular-nums whitespace-nowrap px-3 py-2.5 text-right">
                        <div className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                          PDF: {item.pdfDiscount}
                        </div>
                        <div
                          className={
                            validDiscount !== null
                              ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                              : blocked
                                ? 'font-semibold text-[#C62832] dark:text-[#F87171]'
                                : 'text-neutral-400'
                          }
                        >
                          {validDiscount !== null
                            ? `${validDiscount}% valid`
                            : blocked
                              ? 'Blocked'
                              : '0%'}
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        {item.flags.length === 0 ? (
                          <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Clean
                          </span>
                        ) : (
                          <div className="space-y-0.5">
                            {item.flags.map((flag) => {
                              const meta = FLAG_METADATA[flag];
                              return (
                                <div
                                  key={flag}
                                  title={meta.description}
                                  className={`text-[11px] font-semibold ${
                                    meta.severity === 'critical'
                                      ? 'text-[#C62832] dark:text-[#F87171]'
                                      : meta.severity === 'warning'
                                        ? 'text-amber-700 dark:text-amber-400'
                                        : 'text-sky-700 dark:text-sky-400'
                                  }`}
                                >
                                  {meta.label}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          {!blocked && item.salePrice > 0 && (
                            <button
                              type="button"
                              onClick={(e) =>
                                onAddToCart(item, e.currentTarget.getBoundingClientRect())
                              }
                              title="Add this real PDF product to test live cart & mascot"
                              className="inline-flex items-center gap-1 rounded border border-neutral-300 px-2 py-1 text-[11px] font-semibold text-[#202020] transition hover:border-[#C62832] hover:text-[#C62832] dark:border-neutral-700 dark:text-neutral-200 dark:hover:border-[#C62832]"
                            >
                              <Plus className="h-3 w-3" />
                              Cart
                            </button>
                          )}
                          <a
                            href={buildGoogleImageSearchUrl(item.name)}
                            target="_blank"
                            rel="noreferrer"
                            title="Unverified Google Images search query from source PDF (not a verified photo)"
                            className="inline-flex items-center gap-0.5 text-[11px] text-neutral-500 hover:text-[#C62832] dark:text-neutral-400"
                          >
                            Ref
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-neutral-600 dark:text-neutral-400">
          <span className="tabular-nums">
            Page <strong>{safePage}</strong> of <strong>{totalPages}</strong> ·{' '}
            {filteredProducts.length.toLocaleString('en-IN')} matching rows
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-md border border-neutral-300 px-3 py-1.5 font-medium text-[#202020] transition hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-md border border-neutral-300 px-3 py-1.5 font-medium text-[#202020] transition hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Section 1E: Missing Details, Conflicts & Owner Approvals Required */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-bold text-[#202020] dark:text-white">
            6. Decisions, Conflicting Links &amp; Missing Information Flagged for Review
          </h2>
          <span className="text-xs text-neutral-500 dark:text-neutral-400">
            Zero details invented · Ready for your confirmation before Phase 3
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {PENDING_DECISIONS.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-[#161618]"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-sm font-bold text-[#202020] dark:text-white">
                    {item.area}
                  </h3>
                  <span
                    className={`shrink-0 text-[11px] font-bold uppercase tracking-wide ${
                      item.severity === 'critical'
                        ? 'text-[#C62832] dark:text-[#F87171]'
                        : item.severity === 'conflict'
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
                    {item.severity === 'conflict'
                      ? 'Conflict'
                      : item.severity === 'critical'
                        ? 'Critical Review'
                        : 'Pending Input'}
                  </span>
                </div>
                <p className="text-xs font-medium text-neutral-800 dark:text-neutral-200">
                  {item.summary}
                </p>
                <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                  {item.detail}
                </p>
              </div>
              <div className="mt-3 border-t border-neutral-100 pt-2.5 text-[11px] text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
                <strong className="text-neutral-700 dark:text-neutral-300">
                  Wireframe Handling:
                </strong>{' '}
                {item.placeholderInWireframe}
              </div>
            </div>
          ))}
        </div>

        {/* Verified Store Profile Confirmation Strip */}
        <div className="rounded-xl border border-neutral-200 bg-[#F3F3F3] p-4 dark:border-neutral-800 dark:bg-[#161618]">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#C62832]" />
            <div className="space-y-1 text-xs text-neutral-700 dark:text-neutral-300">
              <p className="font-bold text-[#202020] dark:text-white">
                Verified Store Information Included Verbatim
              </p>
              <p>
                {BUSINESS_INFO.name} ({BUSINESS_INFO.storeDescription}) · {BUSINESS_INFO.address} ·
                Phone/WhatsApp: <strong>{BUSINESS_INFO.phone}</strong> ·{' '}
                {BUSINESS_INFO.hoursSummary} · Domain (Phase 6):{' '}
                <span className="font-mono">{BUSINESS_INFO.deployment.domain}</span>
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
