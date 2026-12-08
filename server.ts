import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

interface ServerPdfProduct {
  id: number;
  page: number;
  name: string;
  category: string;
  mrp: number;
  salePrice: number;
  pdfDiscount: string;
  flags: string[];
}

interface ChatHistoryEntry {
  sender: 'user' | 'bot';
  text: string;
}

interface CartLineSummary {
  name: string;
  quantity: number;
  salePrice: number;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Load exact 3,805-row PDF product dataset once on server startup
const pdfProductsPath = path.resolve(__dirname, 'src/data/pdfProducts.json');
let PDF_PRODUCTS: ServerPdfProduct[] = [];
try {
  const raw = fs.readFileSync(pdfProductsPath, 'utf-8');
  PDF_PRODUCTS = JSON.parse(raw) as ServerPdfProduct[];
} catch (err) {
  console.error('Failed to load src/data/pdfProducts.json:', err);
}

const BLOCKING_FLAGS = new Set([
  'SALE_EXCEEDS_MRP',
  'ZERO_OR_MISSING_SALE',
  'ZERO_OR_MISSING_MRP',
  'NOT_FOR_SALE',
  'GENERIC_PLACEHOLDER_NAME',
  'BARCODE_ONLY_NAME',
]);

function searchCatalogueForPrompt(query: string): ServerPdfProduct[] {
  const stopWords = new Set([
    'do', 'you', 'have', 'sell', 'stock', 'price', 'cost', 'how', 'much', 'is', 'are',
    'the', 'a', 'an', 'of', 'for', 'in', 'to', 'me', 'find', 'show', 'any', 'what',
    'tell', 'about', 'please', 'bikaner', 'house', 'available', 'rate', 'buy', 'want',
  ]);
  const tokens = query
    .toLowerCase()
    .replace(/[^a-z0-9\s.-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !stopWords.has(t));

  if (tokens.length === 0) return [];

  const scored: Array<{ product: ServerPdfProduct; score: number }> = [];
  for (const product of PDF_PRODUCTS) {
    const hay = `${product.name} ${product.category}`.toLowerCase();
    let score = 0;
    for (const token of tokens) {
      if (hay.includes(token)) score += 2;
      if (product.name.toLowerCase().startsWith(token)) score += 1;
    }
    if (score > 0) {
      const blocked = product.flags.some((f) => BLOCKING_FLAGS.has(f));
      scored.push({ product, score: blocked ? score - 0.5 : score });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.product.id - b.product.id);
  return scored.slice(0, 8).map((s) => s.product);
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, productsLoaded: PDF_PRODUCTS.length });
  });

  app.post('/api/chat', async (req, res) => {
    try {
      const body = req.body as {
        message?: unknown;
        history?: unknown;
        cart?: unknown;
      };

      const message = typeof body?.message === 'string' ? body.message.trim() : '';
      if (!message) {
        res.status(400).json({ error: 'Please enter a message to ask the Bikaner House assistant.' });
        return;
      }

      const history: ChatHistoryEntry[] = Array.isArray(body?.history)
        ? body.history
            .filter(
              (h): h is ChatHistoryEntry =>
                typeof h === 'object' &&
                h !== null &&
                ((h as ChatHistoryEntry).sender === 'user' ||
                  (h as ChatHistoryEntry).sender === 'bot') &&
                typeof (h as ChatHistoryEntry).text === 'string'
            )
            .slice(-6)
        : [];

      const cartItems: CartLineSummary[] = Array.isArray(body?.cart)
        ? body.cart
            .filter(
              (c): c is CartLineSummary =>
                typeof c === 'object' &&
                c !== null &&
                typeof (c as CartLineSummary).name === 'string' &&
                typeof (c as CartLineSummary).quantity === 'number' &&
                typeof (c as CartLineSummary).salePrice === 'number'
            )
            .slice(0, 20)
        : [];

      const matchedProducts = searchCatalogueForPrompt(message);
      const ai = getGeminiClient();

      if (!ai) {
        res.status(503).json({
          error:
            'The Gemini AI assistant is not configured with an API key yet. Please check Settings > Secrets, or contact Bikaner House directly on Phone/WhatsApp 070052 72334.',
          code: 'GEMINI_KEY_MISSING',
          matchedProducts: matchedProducts.slice(0, 4),
        });
        return;
      }

      const catalogueContext =
        matchedProducts.length > 0
          ? matchedProducts
              .map((p) => {
                const blocked = p.flags.some((f) => BLOCKING_FLAGS.has(f));
                const status = blocked
                  ? `FLAGGED FOR STORE PRICE REVIEW (${p.flags.join(', ')})`
                  : p.flags.includes('GST_EXCLUSIVE_SUSPECT')
                    ? 'Listed (GST-exclusive pricing verification pending)'
                    : 'Verified PDF listing';
                return `- ${p.name} | Category: ${p.category} | MRP: ₹${p.mrp} | Sale Price: ₹${p.salePrice} | Status: ${status}`;
              })
              .join('\n')
          : 'No exact matching products were found in the 3,805-row PDF for this query.';

      const cartContext =
        cartItems.length > 0
          ? cartItems.map((c) => `- ${c.name} ×${c.quantity} (₹${c.salePrice} each)`).join('\n')
          : 'Customer shopping bag is currently empty (0 items).';

      const systemInstruction = `You are the official Bikaner House 3D shopping-bag mascot assistant for Bikaner House, a departmental grocery and daily-needs store in Agartala, Tripura, India.

VERIFIED STORE FACTS (use ONLY these verified facts):
- Business Name: Bikaner House (Departamental store)
- Tagline: One Stop Solution for All Your Daily Needs
- Official Website: https://bikanerhouse.com
- Address: Ground Floor, Roodraksh Kamalkali, Ramnagar, 03, TG Rd, Krishna Nagar, Agartala, Tripura 799001, India.
- Opening Hours: Monday to Sunday, 9 AM to 11 PM.
- Phone & WhatsApp: 070052 72334
- Official Business Email: bikanerhouseagt@gmail.com
- Home Delivery & Store Pickup Pricing:
  • Store Pickup: ₹0 (Free) from Krishna Nagar, Agartala.
  • Home Delivery within 2 km of the store: ₹20 flat fee.
  • Home Delivery beyond 2 km: ₹20 base + additional distance-based fee (admin-configurable; final fee confirmed at checkout/store until owner sets extra rate).
- Bikaner Rewards Programme:
  • Eligible purchase MUST be strictly greater than ₹100 (post-discount product amount, EXCLUDING delivery charge).
  • Earning rate: 1 reward point per ₹50 spent (rounded down: e.g., ₹100 -> 0 pts, ₹101 -> 2 pts, ₹150 -> 3 pts, ₹200 -> 4 pts, ₹500 -> 10 pts).
  • Individual points expire exactly 3 calendar months after credit date; the programme itself is ongoing until paused/stopped by Admin.
  • Redemption rupee conversion & limits are pending store owner configuration (NEVER invent rupee values per point or minimum redemption counts).
- UNCONFIGURED / HELD FOR LATER (NEVER invent values for these): Extra per-km delivery rate beyond 2 km, online payment gateway name, rewards redemption rupee value/limits, and legal/refund policy text. If asked about them, politely explain they are pending store owner configuration and share Phone/WhatsApp 070052 72334 or email bikanerhouseagt@gmail.com.

STRICT RULES:
1. Keep replies concise, warm, helpful, and under 120 words.
2. ONLY cite products and prices present in the MATCHED CATALOGUE ROWS provided below. Never invent products, discounts, or stock counts.
3. If a matched product is marked FLAGGED FOR STORE PRICE REVIEW, clearly note that its price is being verified by the store before checkout.
4. If the item is not in the matched rows, politely state you cannot confirm it from the catalogue and offer direct help via Phone/WhatsApp 070052 72334 or email bikanerhouseagt@gmail.com.

CUSTOMER LIVE CART:
${cartContext}

MATCHED CATALOGUE ROWS FROM VERIFIED 3,805-ITEM PDF:
${catalogueContext}`;

      const conversationTranscript = history
        .map((h) => `${h.sender === 'user' ? 'Customer' : 'Assistant'}: ${h.text}`)
        .join('\n');

      const prompt = conversationTranscript
        ? `${conversationTranscript}\nCustomer: ${message}\nAssistant:`
        : `Customer: ${message}\nAssistant:`;

      const callGemini = () =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            systemInstruction,
          },
        });

      let response;
      try {
        response = await callGemini();
      } catch (firstErr: unknown) {
        const msg = firstErr instanceof Error ? firstErr.message : '';
        if (msg.includes('503') || msg.includes('UNAVAILABLE')) {
          await new Promise((r) => setTimeout(r, 700));
          response = await callGemini();
        } else {
          throw firstErr;
        }
      }

      const reply = response.text?.trim();
      if (!reply) {
        res.status(502).json({
          error:
            'The AI assistant returned an empty response. Please try again, call 070052 72334, or email bikanerhouseagt@gmail.com.',
          matchedProducts: matchedProducts.slice(0, 4),
        });
        return;
      }

      res.json({
        reply,
        matchedProducts: matchedProducts.slice(0, 4),
      });
    } catch (error: unknown) {
      console.error('Gemini /api/chat error:', error);
      const rawMsg = error instanceof Error ? error.message : 'Unknown error';
      const isBusy = rawMsg.includes('503') || rawMsg.includes('UNAVAILABLE') || rawMsg.includes('high demand');
      const matchedProducts = searchCatalogueForPrompt(
        typeof req.body?.message === 'string' ? req.body.message : ''
      );
      res.status(isBusy ? 503 : 502).json({
        error: isBusy
          ? 'Our Gemini assistant is temporarily busy due to high demand. Please try again shortly, browse the matched items below, or reach Bikaner House at 070052 72334 / bikanerhouseagt@gmail.com.'
          : 'Unable to reach the Gemini shopping assistant right now. Please try again or reach Bikaner House at 070052 72334 / bikanerhouseagt@gmail.com.',
        matchedProducts: matchedProducts.slice(0, 4),
      });
    }
  });

  // In-memory bounded support & enquiry log (sanitized plain text, zero credentials exposed)
  interface SupportEnquiryRecord {
    id: string;
    name: string;
    contact: string;
    topic: string;
    message: string;
    source: 'contact_form' | 'chatbot_escalation';
    recipientEmail: string;
    createdAt: string;
    dispatchedExternally: boolean;
  }

  const supportEnquiries: SupportEnquiryRecord[] = [];
  const SUPPORT_RECIPIENT = (process.env.SUPPORT_EMAIL || 'bikanerhouseagt@gmail.com').trim();

  function sanitizePlainText(value: unknown, maxLen: number): string {
    if (typeof value !== 'string') return '';
    return value
      .replace(/[\u0000-\u001F\u007F]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, maxLen);
  }

  function isSafeExternalHttpsWebhook(rawUrl: string): boolean {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== 'https:') return false;
      const host = parsed.hostname.toLowerCase();
      if (
        host === 'localhost' ||
        host === '127.0.0.1' ||
        host === '::1' ||
        host === '0.0.0.0' ||
        host.endsWith('.local') ||
        host.endsWith('.internal') ||
        /^10\./.test(host) ||
        /^192\.168\./.test(host) ||
        /^169\.254\./.test(host) ||
        /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
      ) {
        return false;
      }
      return true;
    } catch {
      return false;
    }
  }

  app.get('/api/support-enquiries', (_req, res) => {
    res.json({
      recipientEmail: SUPPORT_RECIPIENT,
      enquiries: supportEnquiries.slice(0, 25),
    });
  });

  app.post('/api/support-enquiry', async (req, res) => {
    try {
      const body = req.body as Record<string, unknown> | null;
      const name = sanitizePlainText(body?.name, 80);
      const contact = sanitizePlainText(body?.contact, 80);
      const topic = sanitizePlainText(body?.topic, 60) || 'General Store Enquiry';
      const message = sanitizePlainText(body?.message, 1200);
      const source =
        body?.source === 'chatbot_escalation' ? 'chatbot_escalation' : 'contact_form';

      if (name.length < 2) {
        res.status(400).json({ error: 'Please enter your name (at least 2 characters).' });
        return;
      }
      if (contact.length < 5) {
        res.status(400).json({ error: 'Please provide a valid phone number or email address.' });
        return;
      }
      if (message.length < 5) {
        res.status(400).json({ error: 'Please enter a brief message (at least 5 characters).' });
        return;
      }

      let dispatchedExternally = false;
      const webhookUrl = process.env.EMAIL_WEBHOOK_URL?.trim();
      const emailApiKey = process.env.EMAIL_API_KEY?.trim();

      if (webhookUrl && isSafeExternalHttpsWebhook(webhookUrl)) {
        try {
          const headers: Record<string, string> = { 'Content-Type': 'application/json' };
          if (emailApiKey) {
            headers['Authorization'] = `Bearer ${emailApiKey}`;
          }
          const resp = await fetch(webhookUrl, {
            method: 'POST',
            headers,
            body: JSON.stringify({
              to: SUPPORT_RECIPIENT,
              subject: `[Bikaner House] ${topic} from ${name}`,
              text: `Website: https://bikanerhouse.com\nName: ${name}\nContact: ${contact}\nSource: ${source}\n\nMessage:\n${message}`,
            }),
          });
          dispatchedExternally = resp.ok;
        } catch (dispatchErr) {
          console.error('Support email webhook dispatch failed:', dispatchErr);
        }
      }

      const record: SupportEnquiryRecord = {
        id: `ENQ-${Date.now().toString(36).toUpperCase()}`,
        name,
        contact,
        topic,
        message,
        source,
        recipientEmail: SUPPORT_RECIPIENT,
        createdAt: new Date().toISOString(),
        dispatchedExternally,
      };
      supportEnquiries.unshift(record);
      if (supportEnquiries.length > 100) {
        supportEnquiries.length = 100;
      }

      res.status(201).json({
        ok: true,
        enquiry: record,
        note: dispatchedExternally
          ? `Your message has been delivered to ${SUPPORT_RECIPIENT}.`
          : `Logged securely for ${SUPPORT_RECIPIENT} (configure server EMAIL_WEBHOOK_URL for automatic SMTP/webhook dispatch).`,
      });
    } catch (err) {
      console.error('Error handling /api/support-enquiry:', err);
      res.status(500).json({
        error: `Unable to submit enquiry right now. Please email ${SUPPORT_RECIPIENT} or call 070052 72334.`,
      });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Bikaner House server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
