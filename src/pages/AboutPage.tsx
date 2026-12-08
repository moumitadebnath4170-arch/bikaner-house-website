import { ArrowRight, Clock, ExternalLink, Mail, MapPin, Phone, Store, Truck } from 'lucide-react';
import { ASSETS, BUSINESS_INFO } from '../data/businessConfig';
import type { SitePageId } from '../utils/siteRouter';

interface AboutPageProps {
  onNavigate: (
    page: Exclude<SitePageId, 'not-found'>,
    options?: { query?: string; category?: string }
  ) => void;
}

const DEPARTMENTS = [
  'Groceries & Daily Staples',
  'Snacks, Chips & Namkeen',
  'Biscuits, Cookies & Bakery',
  'Tea, Coffee & Health Drinks',
  'Dairy & Beverages',
  'Personal Care & Hygiene',
  'Household & Cleaning Essentials',
  'Breakfast & Everyday Nutrition',
];

export function AboutPage({ onNavigate }: AboutPageProps) {
  return (
    <div
      data-testid="about-page"
      className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 sm:py-12 lg:px-8"
    >
      {/* Authentic Store Identity Header */}
      <section className="flex flex-col items-start gap-6 rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-[#17171A] sm:flex-row sm:items-center sm:p-8">
        <div className="h-24 w-28 shrink-0 overflow-hidden rounded-xl bg-white p-2 ring-1 ring-neutral-200">
          <img
            src={ASSETS.logo}
            alt="Bikaner House Official Logo"
            className="h-full w-full object-contain"
          />
        </div>
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-extrabold text-[#171717] dark:text-white sm:text-3xl">
            About {BUSINESS_INFO.name}
          </h1>
          <p className="text-sm font-semibold text-[#BD2938] dark:text-[#F87171]">
            {BUSINESS_INFO.tagline}.
          </p>
          <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
            Bikaner House is a departmental grocery and daily-needs store located in Krishna Nagar,
            Agartala, Tripura. We bring together everyday groceries, snacks, beverages, dairy,
            personal care, and household items under one roof — available for both in-store shopping
            and convenient local ordering.
          </p>
        </div>
      </section>

      {/* Core Store Services */}
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-[#17171A]">
          <Truck className="mb-2.5 h-5 w-5 text-[#BD2938]" />
          <h2 className="font-display text-base font-bold text-[#171717] dark:text-white">
            Home Delivery in Agartala
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
            Flat ₹20 delivery fee for addresses within 2 km of our store. For addresses beyond 2 km,
            any additional distance charge is confirmed transparently with the customer before
            dispatch.
          </p>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-[#17171A]">
          <Store className="mb-2.5 h-5 w-5 text-[#BD2938]" />
          <h2 className="font-display text-base font-bold text-[#171717] dark:text-white">
            Free Store Pickup
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
            Browse our catalogue online and pick up your order directly from our Krishna Nagar
            store with ₹0 delivery charge.
          </p>
        </div>
      </section>

      {/* Departments Stocked */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-[#17171A]">
        <h2 className="font-display text-lg font-bold text-[#171717] dark:text-white">
          What You Will Find at Bikaner House
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {DEPARTMENTS.map((dept) => (
            <div
              key={dept}
              className="flex items-center justify-between rounded-lg border border-neutral-100 bg-neutral-50 px-3.5 py-2.5 text-xs font-semibold text-[#171717] dark:border-neutral-800 dark:bg-[#1D1D22] dark:text-neutral-200"
            >
              <span>{dept}</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#BD2938]" />
            </div>
          ))}
        </div>
      </section>

      {/* Verified Store Address & Hours */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-[#17171A]">
        <h2 className="font-display text-lg font-bold text-[#171717] dark:text-white">
          Visit Our Store
        </h2>
        <div className="mt-4 grid gap-4 text-xs text-neutral-600 dark:text-neutral-300 sm:grid-cols-2">
          <div className="space-y-2.5">
            <div className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#BD2938]" />
              <span>{BUSINESS_INFO.address}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0 text-[#BD2938]" />
              <span>Open Monday – Sunday, 9 AM – 11 PM</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0 text-[#BD2938]" />
              <a
                href={`tel:${BUSINESS_INFO.phone.replace(/\s+/g, '')}`}
                className="font-semibold text-[#171717] hover:text-[#BD2938] dark:text-white"
              >
                {BUSINESS_INFO.phone}
              </a>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0 text-[#BD2938]" />
              <a
                href={`mailto:${BUSINESS_INFO.email}`}
                className="hover:text-[#BD2938] dark:hover:text-[#F87171]"
              >
                {BUSINESS_INFO.email}
              </a>
            </div>
          </div>

          <div className="flex flex-col justify-center gap-2.5 sm:items-end">
            <a
              href={BUSINESS_INFO.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#BD2938] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#9D1F2C]"
            >
              Open Store in Google Maps
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={() => onNavigate('products')}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-neutral-300 px-5 py-2.5 text-xs font-semibold text-[#171717] transition hover:border-[#BD2938] hover:text-[#BD2938] dark:border-neutral-700 dark:text-neutral-200"
            >
              Browse All Products
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
