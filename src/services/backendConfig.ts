/**
 * Backend Integration Preparation Layer for Bikaner House (https://bikanerhouse.com).
 *
 * Security policy:
 * - NEVER store private API keys, payment secrets, SMTP credentials, or admin tokens here.
 * - All sensitive integrations (Firebase Admin, Payment Gateway signatures, Gemini API,
 *   transactional email delivery) must run on a secured backend server.
 * - On static GitHub Pages deployments without VITE_API_BASE_URL, the website clearly
 *   operates in static-frontend mode and informs customers honestly when a server-only
 *   feature (like live online card/UPI payment processing) requires backend activation.
 */

const RAW_API_BASE =
  (typeof import.meta !== 'undefined' &&
    (import.meta as { env?: { VITE_API_BASE_URL?: string } }).env?.VITE_API_BASE_URL) ||
  '';

export const BACKEND_CONFIG = {
  /** Optional external API origin (empty string means same-origin /api/* when Express server runs) */
  apiBaseUrl: RAW_API_BASE.replace(/\/+$/, ''),
  /** Online payment gateway remains disabled until store owner connects a verified backend gateway */
  paymentGatewayProvider: null as string | null,
  /** Customer accounts & order history sync will connect once Firebase/Backend Auth is activated */
  customerAccountsEnabled: false,
  /** Official recipient for customer enquiries & support escalations */
  supportEmail: 'bikanerhouseagt@gmail.com',
} as const;

export const PLANNED_BACKEND_ENDPOINTS = {
  chat: '/api/chat',
  supportEnquiry: '/api/support-enquiry',
  orders: '/api/orders',
  paymentSession: '/api/payments/create-session',
  rewardsBalance: '/api/rewards/balance',
} as const;

/**
 * Resolves an API path against optional VITE_API_BASE_URL or same-origin /api/*.
 */
export function resolveApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return BACKEND_CONFIG.apiBaseUrl
    ? `${BACKEND_CONFIG.apiBaseUrl}${normalizedPath}`
    : normalizedPath;
}
