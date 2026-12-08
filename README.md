# Bikaner House — Official Business Website

Official responsive e-commerce storefront for **Bikaner House** (*One Stop Solution for All Your Daily Needs*), a departmental grocery store in Krishna Nagar, Agartala, Tripura.

- **Official Domain:** `https://bikanerhouse.com`
- **Business Email:** `bikanerhouseagt@gmail.com`
- **Phone / WhatsApp:** `070052 72334`
- **Store Address:** Ground Floor, Roodraksh Kamalkali, Ramnagar, 03, TG Rd, Krishna Nagar, Agartala, Tripura 799001, India.
- **Opening Hours:** Monday – Sunday, 9 AM – 11 PM
- **Google Maps:** https://maps.app.goo.gl/NGEqVHCcuJcAENF48

---

## Project Folder Structure

```text
.
├── .github/workflows/deploy.yml      # Automatic GitHub Pages deployment workflow
├── public/
│   ├── .nojekyll                     # Ensures GitHub Pages serves Vite assets cleanly
│   ├── 404.html                      # Branded fallback 404 page for static hosting
│   ├── robots.txt                    # Search engine crawl rules
│   ├── sitemap.xml                   # Official sitemap for https://bikanerhouse.com
│   ├── data/products.json            # Full 3,805-item verified store catalogue JSON
│   └── assets/
│       ├── aistudio/                 # Official Bikaner House logo & reference assets
│       └── products/                 # Authentic photos for the 7 featured homepage products
├── src/
│   ├── App.tsx                       # Multi-page storefront shell, cart & theme persistence
│   ├── components/
│   │   ├── site/SiteHeader.tsx       # Sticky header, search autocomplete, theme toggle, cart badge
│   │   ├── site/SiteFooter.tsx       # Official business footer & copyright
│   │   ├── MascotCartVisual.tsx      # Interactive 3D shopping-bag mascot + dialogue + hourly routine
│   │   ├── BikanerMascot3DCanvas.tsx # Genuine Three.js 3D shopping-bag character renderer
│   │   ├── BikanerLoadingScreen.tsx  # Branded welcome loading screen
│   │   └── FloatingMascotCompanion.tsx # Roaming 3D mascot + bottom-right AI chatbot drawer
│   ├── pages/
│   │   ├── HomePage.tsx              # Mobile-first homepage (mascot first, 7 photo items + text items)
│   │   ├── ProductsPage.tsx          # Full 3,805-item searchable, filterable, sortable catalogue
│   │   ├── AboutPage.tsx             # Authentic store overview, services & Google Maps link
│   │   ├── RewardsPage.tsx           # Bikaner Rewards rules & interactive points estimator
│   │   ├── CartCheckoutPage.tsx      # Persistent cart, delivery/pickup calculator & offline checkout
│   │   ├── ContactPage.tsx           # Validated contact form + store details
│   │   └── NotFoundPage.tsx          # Branded 404 page
│   ├── data/
│   │   ├── businessConfig.ts         # Verified store contact, address, hours & asset paths
│   │   ├── featuredProducts.ts       # Exact 7 homepage featured products with supplied photos
│   │   └── pdfProducts.json          # Structured 3,805-item product catalogue
│   ├── services/backendConfig.ts     # Backend integration preparation layer (no secrets)
│   ├── three/bikanerMascot3D.ts      # Procedural 3D mascot rig, animations & 9 facial expressions
│   └── utils/                        # Pure business logic & unit tests (router, rewards, delivery, mascot)
├── server.ts                         # Optional Node/Express server for Gemini AI chat & email webhooks
├── index.html                        # SEO metadata, Schema.org JSON-LD, official favicon & theme bootstrap
└── vite.config.ts                    # Vite build config with GitHub Pages relative asset support
```

---

## Testing Locally

1. **Install dependencies** (requires Node.js 20+):
   ```bash
   npm install
   ```
2. **Start the local development server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your browser.
3. **Run unit tests:**
   ```bash
   npx tsx --test src/utils/*.test.ts
   ```
4. **Build the static production bundle (for GitHub Pages):**
   ```bash
   GITHUB_PAGES=true npm run build
   ```
   The static output is generated inside `dist/`.

---

## Upload to GitHub & Deploy Free on GitHub Pages

1. **Push the project to your repository:**
   ```bash
   git init
   git branch -M main
   git add .
   git commit -m "Deploy official Bikaner House website"
   git remote add origin https://github.com/moumitadebnath4170-arch/my-first-website.git
   git push -u origin main
   ```
2. **Enable GitHub Pages in repository settings:**
   - Open your repository on GitHub -> **Settings** -> **Pages**.
   - Under **Build and deployment** -> **Source**, choose **GitHub Actions**.
   - The included `.github/workflows/deploy.yml` workflow will automatically build (`GITHUB_PAGES=true npm run build`) and publish the site whenever you push to `main`.
   - Your free live preview URL will be `https://moumitadebnath4170-arch.github.io/my-first-website/`.

### Connecting Custom Domain (`bikanerhouse.com`)

1. In GitHub **Settings -> Pages -> Custom domain**, enter `bikanerhouse.com` and click **Save**.
2. At your domain registrar DNS panel, add:
   - **A records** for `@` pointing to GitHub Pages IPs (`185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`).
   - **CNAME record** for `www` pointing to `moumitadebnath4170-arch.github.io`.
3. Once DNS propagates, enable **Enforce HTTPS** in GitHub Pages settings.

---

## Feature Readiness Summary

### Fully Functional Immediately (Static Frontend / GitHub Pages)
- Complete responsive multi-page storefront (**Home**, **Products**, **About Us**, **Rewards**, **Cart & Checkout**, **Contact**, **404**).
- Dedicated mobile-first layout (3D mascot and dialogue appear before the hero heading on mobile).
- Light, Dark, and Default (device-synced) theme switcher persisted in `localStorage`.
- Exact 7 homepage featured products with supplied packaging photos + full 3,805-item text-only searchable/filterable/sortable catalogue.
- Interactive Three.js 3D shopping-bag mascot synchronized live with the customer's cart, plus roaming companion mascot.
- Persistent browser shopping cart (`localStorage`) with quantity adjustments, removal, and subtotal/savings calculation.
- Delivery & Pickup pricing calculator (₹20 flat within 2 km; Free ₹0 Store Pickup; clear confirmation notice beyond 2 km).
- Offline order request preparation with one-click WhatsApp order summary handoff.
- Bikaner Rewards rules and interactive points estimator (`> ₹100`, `FLOOR(eligible / 50)`, 3-month point validity).
- Validated Contact Us form with direct email draft handoff to `bikanerhouseagt@gmail.com`.

### Features Prepared for Future Backend Activation
- **Live Gemini AI Chatbot (`/api/chat`):** Works automatically when `server.ts` runs with `GEMINI_API_KEY` set in server secrets; on static GitHub Pages without a backend, the chatbot transparently explains static-mode operation, searches the local catalogue, and offers customer-confirmed email escalation to `bikanerhouseagt@gmail.com`.
- **Online Payment Gateway (UPI/Cards):** Disabled safely on static hosting (no card details are ever collected or stored in the browser); connect a verified server-side gateway (e.g., Razorpay/Cashfree) via `src/services/backendConfig.ts`.
- **Automated Outbound Contact Emails (`/api/support-enquiry`):** Configure `EMAIL_WEBHOOK_URL` and `EMAIL_API_KEY` in server environment variables.
- **Customer Accounts, Persistent Order Database & Private Admin Dashboard:** Prepared for future Firebase or Node/PostgreSQL backend activation; no admin panels or secrets are exposed publicly.
