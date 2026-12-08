const ASSET_BASE =
  (typeof import.meta !== 'undefined' &&
    (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL) ||
  '/';

const assetUrl = (relativePath: string): string =>
  `${ASSET_BASE.endsWith('/') ? ASSET_BASE : `${ASSET_BASE}/`}${relativePath.replace(/^\/+/, '')}`;

export const ASSETS = {
  logo: assetUrl('assets/aistudio/640204497_18018274667658746_6652536348193956866_n_5bafb473.jpg'),
  mascot: assetUrl('assets/aistudio/Cheerful_Grocery_Bag_Mascot_in_Supermarket_199feb37.png'),
  mascotEmptyCutout: assetUrl('assets/aistudio/mascot_floating_empty.png'),
  themeReference: assetUrl('assets/aistudio/Bikaner_House_Light_and_Dark_Themes_06ceca8b.png'),
  pdfSourceName: 'product_list_with_image_search_links.pdf',
} as const;

export const BUSINESS_INFO = {
  name: 'Bikaner House',
  tagline: 'One Stop Solution for All Your Daily Needs',
  storeDescription: 'Departamental store',
  address:
    'Ground Floor, Roodraksh Kamalkali, Ramnagar, 03, TG Rd, Krishna Nagar, Agartala, Tripura 799001, India.',
  shortAddress: 'Roodraksh Kamalkali, Ramnagar 03, TG Rd, Krishna Nagar, Agartala 799001',
  phone: '070052 72334',
  whatsapp: '070052 72334',
  email: 'bikanerhouseagt@gmail.com',
  instagram: 'https://www.instagram.com/bikanerhouse.agt/?utm_source=ig_web_button_share_sheet',
  googleMapsUrl: 'https://maps.app.goo.gl/NGEqVHCcuJcAENF48',
  googleBusinessProfileSection2: 'https://share.google/YtV7DLC0mWLKNiwhI',
  googleBusinessProfileSection19: 'https://share.google/OaUzDPWmlg3ZRlWIh',
  website: 'https://bikanerhouse.com',
  openingHours: [
    { day: 'Monday', hours: '9 AM – 11 PM' },
    { day: 'Tuesday', hours: '9 AM – 11 PM' },
    { day: 'Wednesday', hours: '9 AM – 11 PM' },
    { day: 'Thursday', hours: '9 AM – 11 PM' },
    { day: 'Friday', hours: '9 AM – 11 PM' },
    { day: 'Saturday', hours: '9 AM – 11 PM' },
    { day: 'Sunday', hours: '9 AM – 11 PM' },
  ],
  hoursSummary: 'Open Daily · 9 AM – 11 PM',
  deployment: {
    hostingProvider: 'Moumita Debnath',
    domain: 'bikanerhouse.com',
    canonicalOrigin: 'https://bikanerhouse.com',
    registrarDnsPlaceholder: '[INSERT DOMAIN REGISTRAR / DNS PROVIDER DETAILS]',
    dnsStatus: 'Pending DNS & hosting verification',
    authRedirectUri: 'https://bikanerhouse.com/auth/callback',
    firebaseAuthorizedDomains: ['bikanerhouse.com', 'www.bikanerhouse.com'],
    paymentCallbackUrl: 'https://bikanerhouse.com/api/payments/callback',
    githubRepo: 'https://github.com/moumitadebnath4170-arch/my-first-website.git',
  },
} as const;

export const BRAND_SWATCHES = [
  { name: 'Bikaner Brand Red', hex: '#C62832', role: 'Primary buttons, active navigation, discount accents, cart count' },
  { name: 'Pure White', hex: '#FFFFFF', role: 'Light mode background, product cards, high-contrast button text' },
  { name: 'Charcoal Ink', hex: '#202020', role: 'Primary light-mode typography, dark-mode card foundation' },
  { name: 'Neutral Grey', hex: '#F3F3F3', role: 'Light mode section alternating surfaces and subtle separators' },
] as const;

export interface PendingDecisionItem {
  id: string;
  area: string;
  severity: 'conflict' | 'critical' | 'pending';
  summary: string;
  detail: string;
  placeholderInWireframe: string;
}

export const PENDING_DECISIONS: PendingDecisionItem[] = [
  {
    id: 'gst-pricing',
    area: 'PDF Sale Price vs. GST-Exclusive Export (1,379 rows)',
    severity: 'critical',
    summary: '1,379 items show exact GST-divisor discounts (4.8%, 10.7%, or 15.3%).',
    detail:
      'Examples: MRP ₹10 -> Sale ₹9.52 (5% GST divisor), MRP ₹100 -> Sale ₹84.75 (18% GST divisor). Please confirm whether the POS exported pre-tax taxable values as Sale Price or genuine customer discounts before publishing online prices.',
    placeholderInWireframe: 'Flagged for review in Audit & Admin; valid discounts shown only where verified.',
  },
  {
    id: 'sale-gt-mrp',
    area: 'Sale Price Exceeding MRP (502 rows) & Zero/Placeholder Rows',
    severity: 'critical',
    summary: '502 items have Sale Price higher than MRP, 19 exceed 50% off, 14 are "(Not For Sale)", and 7 are generic "Item" at ₹0.',
    detail:
      'Examples: Aashirvaad Atta (MRP ₹1 / Sale ₹55 = -5400%), Almond 1 Kg (Not For Sale), 7 rows named "Item" with ₹0 sale price, 1 zero-MRP row, 1 barcode-only name (8901725004675), and 6 PDF digit-shift typos (e.g., 100 m18l). Confirm whether to quarantine these in Admin draft review.',
    placeholderInWireframe: 'Discount hidden & review warning displayed on flagged items; never silently altered.',
  },
  {
    id: 'gbp-conflict',
    area: 'Conflicting Google Business Profile URLs',
    severity: 'conflict',
    summary: 'Two different Google Business Profile links were provided in the brief.',
    detail:
      'Section 2 specifies https://share.google/YtV7DLC0mWLKNiwhI whereas Section 19 specifies https://share.google/OaUzDPWmlg3ZRlWIh. Please confirm which URL is the official Google Business Profile.',
    placeholderInWireframe: 'Both links listed in Audit for selection; Google Maps link verified.',
  },
  {
    id: 'pdf-categories',
    area: 'No Category Column in Source PDF',
    severity: 'critical',
    summary: 'The 61-page PDF contains only Product Name, MRP, Sale Price, Discount, and Google Image Search Link.',
    detail:
      'Provisional categories were grouped from product names for Phase 1–2 review. Ambiguous keyword edge cases (e.g., "Bingo Cream & Onion", "Aashirvaad Jeera Powder", "Bisk Farm Fresh Plum Cake") need category verification before Phase 3 database import.',
    placeholderInWireframe: '11 provisional grocery categories + 1 Flagged bucket shown.',
  },
  {
    id: 'product-images',
    area: 'Homepage Featured Photos (7 Supplied PDF Photos Active · High-Res Optional)',
    severity: 'pending',
    summary: 'The 7 homepage featured products display the genuine photographs supplied in daily_use_products.pdf at native crisp scale; all remaining catalogue listings stay strictly text-only.',
    detail:
      'Extracted photographs are displayed without upscaling so brand packaging remains sharp and authentic. High-resolution authorised photographs can be swapped in anytime. The remaining 3,798 catalogue products strictly remain text-only.',
    placeholderInWireframe: '7 Featured Products with supplied PDF photos · General catalogue strictly text-only',
  },
  {
    id: 'domain-dns',
    area: 'Official Domain DNS & Hosting Verification (https://bikanerhouse.com)',
    severity: 'pending',
    summary: 'Configured https://bikanerhouse.com across canonical SEO tags, sitemap.xml, robots.txt, Open Graph, auth redirects, Firebase authorized domains, and payment callbacks.',
    detail:
      'Domain registrar & DNS records remain pending verification ([INSERT DOMAIN REGISTRAR / DNS PROVIDER DETAILS]). Do not treat bikanerhouse.com as live until DNS A/CNAME/SSL propagation is verified.',
    placeholderInWireframe: 'https://bikanerhouse.com · [INSERT DOMAIN REGISTRAR / DNS PROVIDER DETAILS]',
  },
  {
    id: 'business-email',
    area: 'Official Business Email Wired · Outbound SMTP/Webhook Pending',
    severity: 'pending',
    summary: 'Official store email bikanerhouseagt@gmail.com is configured across Contact, Footer, Support, AI Escalations, and Admin.',
    detail:
      'Customer enquiries route securely through backend /api/support-enquiry. To enable automated outbound email delivery to bikanerhouseagt@gmail.com, set EMAIL_WEBHOOK_URL and EMAIL_API_KEY in server environment secrets (never stored in frontend code).',
    placeholderInWireframe: 'bikanerhouseagt@gmail.com active · Server env transport optional',
  },
  {
    id: 'payment-gateway',
    area: 'Online Payment Gateway Selection',
    severity: 'pending',
    summary: 'Online payment provider is currently [INSERT PAYMENT GATEWAY].',
    detail:
      'Confirm preferred Indian payment gateway (e.g., Razorpay, Cashfree, PhonePe PG, or PayU) before live checkout activation. Offline Cash on Delivery & Pay at Store are ready.',
    placeholderInWireframe: 'Online Payment ([INSERT PAYMENT GATEWAY]) + Offline COD / Pay at Store',
  },
  {
    id: 'delivery-config',
    area: 'Agartala Delivery Beyond 2 km & Distance Matrix API Config',
    severity: 'pending',
    summary: 'Within 2 km is ₹20 flat and Store Pickup is ₹0 (Free). Extra fee beyond 2 km and Google Distance Matrix API remain Admin-configurable.',
    detail:
      'Checkout computes ₹20 for <= 2 km and ₹0 for Store Pickup automatically. For addresses > 2 km, configure [INSERT EXTRA DELIVERY CHARGE PER KM OR DISTANCE SLAB] and [INSERT GOOGLE MAPS / DISTANCE MATRIX API CONFIGURATION] in Admin.',
    placeholderInWireframe: '₹20 (<= 2 km) · > 2 km: [INSERT EXTRA DELIVERY CHARGE PER KM OR DISTANCE SLAB]',
  },
  {
    id: 'rewards-formula',
    area: 'Bikaner Rewards Redemption Conversion Values (Admin-Configurable)',
    severity: 'pending',
    summary: 'Earning (> ₹100 -> 1 pt per ₹50, excl. delivery) and 3-month individual expiry are live. Redemption conversion stays configurable.',
    detail:
      'No redemption rupee value or minimum limit has been invented. Admin can configure [INSERT HOW MANY POINTS CAN BE REDEEMED], [INSERT REDEMPTION VALUE IN RUPEES], [INSERT MINIMUM REDEMPTION REQUIREMENT], and [INSERT ANY REDEMPTION LIMITS, IF APPLICABLE].',
    placeholderInWireframe: 'Earn: >₹100 -> 1 pt/₹50 (3-mo expiry) · Redemption: Admin placeholders',
  },
  {
    id: 'offers-and-legal',
    area: 'Legal & FAQ Policy Pages (Homepage Promo Slot Removed)',
    severity: 'pending',
    summary: 'The promotional slot has been removed completely from the public homepage. FAQ, Privacy, Terms, Refund, and Delivery policies remain marked "hold for later".',
    detail:
      'No placeholder promotional banners or admin edit controls appear on the public homepage. Structured legal policy placeholders remain on the Contact & Policies view without fabricated legal clauses.',
    placeholderInWireframe: 'Public promo banner removed · Legal & FAQ marked "Hold for Later"',
  },
];
