import { ArrowLeft, Home, ShoppingBag } from 'lucide-react';
import { ASSETS } from '../data/businessConfig';
import type { SitePageId } from '../utils/siteRouter';

interface NotFoundPageProps {
  onNavigate: (page: Exclude<SitePageId, 'not-found'>) => void;
}

export function NotFoundPage({ onNavigate }: NotFoundPageProps) {
  return (
    <div
      data-testid="not-found-page"
      className="mx-auto flex max-w-xl flex-col items-center px-4 py-16 text-center sm:px-6"
    >
      <div className="h-16 w-20 overflow-hidden rounded-xl bg-white p-1.5 ring-1 ring-neutral-200">
        <img
          src={ASSETS.logo}
          alt="Bikaner House Official Logo"
          className="h-full w-full object-contain"
        />
      </div>
      <p className="mt-5 text-xs font-bold uppercase tracking-widest text-[#BD2938]">Error 404</p>
      <h1 className="font-display mt-2 text-2xl font-extrabold text-[#171717] dark:text-white sm:text-3xl">
        Page Not Found
      </h1>
      <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
        The Bikaner House page you are looking for may have moved or does not exist.
      </p>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#BD2938] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#9D1F2C]"
        >
          <Home className="h-4 w-4" />
          Back to Home
        </button>
        <button
          type="button"
          onClick={() => onNavigate('products')}
          className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 px-5 py-2.5 text-xs font-semibold text-[#171717] hover:border-[#BD2938] hover:text-[#BD2938] dark:border-neutral-700 dark:text-neutral-200"
        >
          <ShoppingBag className="h-4 w-4" />
          Browse Products
        </button>
        <button
          type="button"
          onClick={() => window.history.back()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 px-4 py-2.5 text-xs font-medium text-neutral-600 hover:border-neutral-400 dark:border-neutral-800 dark:text-neutral-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Go Back
        </button>
      </div>
    </div>
  );
}
