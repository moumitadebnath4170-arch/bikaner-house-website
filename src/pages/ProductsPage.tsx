import { useEffect, useMemo, useState } from 'react';
import { Filter, Search, SlidersHorizontal, X } from 'lucide-react';
import {
  hasBlockingAnomaly,
  type CartItem,
  type PdfProduct,
} from '../utils/auditLogic';
import { TextOnlyProductCard } from '../components/wireframes/TextOnlyProductCard';

interface ProductsPageProps {
  products: readonly PdfProduct[];
  cart: readonly CartItem[];
  initialQuery: string;
  initialCategory: string;
  onAdd: (product: PdfProduct, qty: number, sourceRect?: DOMRect) => void;
  onIncrement: (productId: number) => void;
  onDecrement: (productId: number) => void;
  onSelectProduct: (rect: DOMRect) => void;
}

type SortOption = 'relevance' | 'price-asc' | 'price-desc' | 'name-asc';
const PAGE_SIZE = 36;

export function ProductsPage({
  products,
  cart,
  initialQuery,
  initialCategory,
  onAdd,
  onIncrement,
  onDecrement,
  onSelectProduct,
}: ProductsPageProps) {
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory || 'All');
  const [sortBy, setSortBy] = useState<SortOption>('relevance');
  const [verifiedOnly, setVerifiedOnly] = useState(true);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setSearchQuery(initialQuery);
    setPage(1);
  }, [initialQuery]);

  useEffect(() => {
    setSelectedCategory(initialCategory || 'All');
    setPage(1);
  }, [initialCategory]);

  const cartQtyById = useMemo(
    () => new Map<number, number>(cart.map((c) => [c.product.id, c.quantity])),
    [cart]
  );

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products) {
      if (verifiedOnly && hasBlockingAnomaly(p.flags)) continue;
      counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
    }
    return [
      { name: 'All', count: Array.from(counts.values()).reduce((a, b) => a + b, 0) },
      ...Array.from(counts.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([name, count]) => ({ name, count })),
    ];
  }, [products, verifiedOnly]);

  const filteredProducts = useMemo(() => {
    const tokens = searchQuery
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);

    const list = products.filter((p) => {
      if (verifiedOnly && hasBlockingAnomaly(p.flags)) return false;
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (tokens.length > 0) {
        const hay = `${p.name} ${p.category}`.toLowerCase();
        if (!tokens.every((t) => hay.includes(t))) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.salePrice - b.salePrice);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.salePrice - a.salePrice);
    }
    if (sortBy === 'name-asc') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [products, searchQuery, selectedCategory, sortBy, verifiedOnly]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filteredProducts.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div
      data-testid="products-page"
      className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
    >
      {/* Page Title & Summary */}
      <div className="flex flex-col justify-between gap-4 border-b border-neutral-200 pb-5 dark:border-neutral-800 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#171717] dark:text-white sm:text-3xl">
            Bikaner House Product Catalogue
          </h1>
          <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400 sm:text-sm">
            Clean text-first store directory across{' '}
            <strong className="tabular-nums text-[#171717] dark:text-white">
              {filteredProducts.length.toLocaleString('en-IN')}
            </strong>{' '}
            matching daily essentials — zero fabricated product images.
          </p>
        </div>

        {/* Search & Sort Controls */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              data-testid="products-search-input"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by product or brand..."
              aria-label="Filter products by name or brand"
              className="w-full rounded-lg border border-neutral-300 bg-white py-2 pr-8 pl-9 text-xs text-[#171717] placeholder:text-neutral-400 focus:border-[#BD2938] focus:outline-none dark:border-neutral-700 dark:bg-[#19191E] dark:text-white sm:w-64"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search query"
                onClick={() => {
                  setSearchQuery('');
                  setPage(1);
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="products-sort" className="sr-only">
              Sort products
            </label>
            <div className="relative flex items-center">
              <SlidersHorizontal className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-neutral-400" />
              <select
                id="products-sort"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as SortOption);
                  setPage(1);
                }}
                className="rounded-lg border border-neutral-300 bg-white py-2 pr-3 pl-8 text-xs font-medium text-[#171717] focus:border-[#BD2938] focus:outline-none dark:border-neutral-700 dark:bg-[#19191E] dark:text-white"
              >
                <option value="relevance">Default Order</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="name-asc">Name: A to Z</option>
              </select>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-2 text-[11px] font-medium text-neutral-700 dark:border-neutral-700 dark:bg-[#19191E] dark:text-neutral-300">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => {
                  setVerifiedOnly(e.target.checked);
                  setPage(1);
                }}
                className="accent-[#BD2938]"
              />
              Verified prices only
            </label>
          </div>
        </div>
      </div>

      {/* Category Filter Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <Filter className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
        {categories.map((cat) => {
          const active = selectedCategory === cat.name;
          return (
            <button
              key={cat.name}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.name);
                setPage(1);
              }}
              className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'border-[#BD2938] bg-[#BD2938] text-white'
                  : 'border-neutral-200 bg-white text-neutral-700 hover:border-[#BD2938] dark:border-neutral-700 dark:bg-[#17171A] dark:text-neutral-300'
              }`}
            >
              {cat.name}{' '}
              <span className={active ? 'text-white/80' : 'text-neutral-400'}>
                ({cat.count})
              </span>
            </button>
          );
        })}
      </div>

      {/* Products Grid or Clean No-Results State */}
      {pageItems.length === 0 ? (
        <div
          data-testid="products-no-results"
          className="rounded-2xl border border-neutral-200 bg-white p-10 text-center dark:border-neutral-800 dark:bg-[#17171A]"
        >
          <p className="font-display text-base font-bold text-[#171717] dark:text-white">
            No matching products found
          </p>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Try a different spelling, shorter keyword, or reset the active category filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('All');
              setPage(1);
            }}
            className="mt-4 rounded-lg bg-[#BD2938] px-4 py-2 text-xs font-bold text-white hover:bg-[#9D1F2C]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {pageItems.map((product) => (
              <TextOnlyProductCard
                key={product.id}
                product={product}
                inCartQty={cartQtyById.get(product.id) ?? 0}
                onAdd={onAdd}
                onIncrement={onIncrement}
                onDecrement={onDecrement}
                onSelectProduct={onSelectProduct}
                compact
              />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-neutral-200 pt-4 dark:border-neutral-800">
              <div className="text-xs text-neutral-500 dark:text-neutral-400">
                Page <strong className="text-[#171717] dark:text-white">{safePage}</strong> of{' '}
                <strong className="text-[#171717] dark:text-white">{totalPages}</strong>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => {
                    setPage((p) => Math.max(1, p - 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-semibold text-[#171717] transition hover:border-[#BD2938] disabled:opacity-40 dark:border-neutral-700 dark:text-white"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => {
                    setPage((p) => Math.min(totalPages, p + 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-semibold text-[#171717] transition hover:border-[#BD2938] disabled:opacity-40 dark:border-neutral-700 dark:text-white"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
