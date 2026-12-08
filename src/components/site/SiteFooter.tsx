import { Clock, ExternalLink, Instagram, Mail, MapPin, Phone } from 'lucide-react';
import { ASSETS, BUSINESS_INFO } from '../../data/businessConfig';
import type { SitePageId } from '../../utils/siteRouter';

interface SiteFooterProps {
  onNavigate: (
    page: Exclude<SitePageId, 'not-found'>,
    options?: { query?: string; category?: string }
  ) => void;
}

const SHOP_CATEGORIES = [
  'Groceries & Staples',
  'Snacks & Namkeen',
  'Biscuits, Cookies & Bakery',
  'Dairy & Beverages',
  'Personal Care',
  'Household Essentials',
];

export function SiteFooter({ onNavigate }: SiteFooterProps) {
  return (
    <footer
      data-testid="site-footer"
      className="mt-10 border-t border-neutral-200 bg-white text-[#171717] dark:border-neutral-800 dark:bg-[#111113] dark:text-neutral-200"
    >
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        {/* Column 1: Official Store Identity */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="h-11 w-14 overflow-hidden rounded-md bg-white p-1 ring-1 ring-neutral-200">
              <img
                src={ASSETS.logo}
                alt="Bikaner House Official Logo"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <div className="font-display text-base font-extrabold text-[#171717] dark:text-white">
                {BUSINESS_INFO.name}
              </div>
              <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                {BUSINESS_INFO.tagline}
              </div>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
            Your neighbourhood departmental grocery store in Krishna Nagar, Agartala — offering
            everyday groceries, snacks, dairy, personal care, and household essentials with Home
            Delivery and Free Store Pickup.
          </p>
          <div className="flex items-center gap-2 pt-1">
            <a
              href={BUSINESS_INFO.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-xs font-semibold text-neutral-700 transition hover:border-[#BD2938] hover:text-[#BD2938] dark:border-neutral-700 dark:text-neutral-300 dark:hover:text-[#F87171]"
            >
              <Instagram className="h-3.5 w-3.5 text-[#BD2938]" />
              Instagram
            </a>
            <a
              href={BUSINESS_INFO.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-xs font-semibold text-neutral-700 transition hover:border-[#BD2938] hover:text-[#BD2938] dark:border-neutral-700 dark:text-neutral-300 dark:hover:text-[#F87171]"
            >
              <MapPin className="h-3.5 w-3.5 text-[#BD2938]" />
              Directions
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>

        {/* Column 2: Quick Navigation */}
        <div>
          <h3 className="font-display text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-white">
            Quick Links
          </h3>
          <ul className="mt-3 space-y-2 text-xs">
            {(
              [
                ['home', 'Home'],
                ['products', 'All Products (3,805 Items)'],
                ['rewards', 'Bikaner Rewards'],
                ['cart', 'Cart & Checkout'],
                ['about', 'About Bikaner House'],
                ['contact', 'Contact Us'],
              ] as const
            ).map(([id, label]) => (
              <li key={id}>
                <a
                  href={id === 'home' ? '/' : `/${id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(id);
                  }}
                  className="text-neutral-600 transition hover:text-[#BD2938] dark:text-neutral-400 dark:hover:text-[#F87171]"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Column 3: Popular Categories */}
        <div>
          <h3 className="font-display text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-white">
            Shop Departments
          </h3>
          <ul className="mt-3 space-y-2 text-xs">
            {SHOP_CATEGORIES.map((category) => (
              <li key={category}>
                <a
                  href={`/products?category=${encodeURIComponent(category)}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('products', { category });
                  }}
                  className="text-neutral-600 transition hover:text-[#BD2938] dark:text-neutral-400 dark:hover:text-[#F87171]"
                >
                  {category}
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Column 4: Verified Store Contact & Hours */}
        <div>
          <h3 className="font-display text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-white">
            Visit &amp; Contact
          </h3>
          <ul className="mt-3 space-y-2.5 text-xs text-neutral-600 dark:text-neutral-400">
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#BD2938]" />
              <span>{BUSINESS_INFO.address}</span>
            </li>
            <li className="flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 shrink-0 text-[#BD2938]" />
              <span>Monday – Sunday: 9 AM – 11 PM</span>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 shrink-0 text-[#BD2938]" />
              <a
                href={`tel:${BUSINESS_INFO.phone.replace(/\s+/g, '')}`}
                className="font-semibold text-[#171717] hover:text-[#BD2938] dark:text-white dark:hover:text-[#F87171]"
              >
                {BUSINESS_INFO.phone} (Call / WhatsApp)
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="h-3.5 w-3.5 shrink-0 text-[#BD2938]" />
              <a
                href={`mailto:${BUSINESS_INFO.email}`}
                className="hover:text-[#BD2938] dark:hover:text-[#F87171]"
              >
                {BUSINESS_INFO.email}
              </a>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom Copyright Strip (extra bottom padding on mobile so floating chat FAB never covers text) */}
      <div className="border-t border-neutral-100 bg-neutral-50/70 px-4 pt-3.5 pb-16 text-center dark:border-neutral-800/80 dark:bg-[#0B0B0D] sm:py-3.5">
        <p
          data-testid="global-copyright"
          className="text-xs font-medium text-neutral-500 dark:text-neutral-400"
        >
          © 2026 Moumita Debnath. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
