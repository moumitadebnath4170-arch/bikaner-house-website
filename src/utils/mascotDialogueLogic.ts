export type MascotDialogueContext =
  | 'homepage'
  | 'browsing'
  | 'product_added'
  | 'empty_cart'
  | 'cart_filling'
  | 'checkout'
  | 'rewards'
  | 'chat_open';

export interface MascotDialogueEntry {
  id: string;
  context: MascotDialogueContext;
  text: string;
  /** Optional expressive reaction while speaking */
  speakMood: 'wave' | 'happy' | 'curious' | 'greeting' | 'celebrate';
}

export type DialogueHistoryMap = Record<string, number>;

export const DIALOGUE_COOLDOWN_MS = 60 * 60 * 1000; // Strict 1 hour (60 minutes)
export const DIALOGUE_STORAGE_KEY = 'bh-mascot-dialogue-history-v1';

/**
 * Curated Bikaner House talking-mascot dialogue library.
 * Short, warm, natural customer messages — zero false claims about real-time stock,
 * unverified offers, or unconfigured redemption values.
 */
export const MASCOT_DIALOGUE_LIBRARY: readonly MascotDialogueEntry[] = [
  // Welcome / Homepage messages (8 unique variations so refreshes stay fresh for hours)
  {
    id: 'home-1',
    context: 'homepage',
    text: 'Hey! Welcome to Bikaner House!',
    speakMood: 'wave',
  },
  {
    id: 'home-2',
    context: 'homepage',
    text: 'Ready for your daily shopping today?',
    speakMood: 'greeting',
  },
  {
    id: 'home-3',
    context: 'homepage',
    text: "Let's find everything you need in one place!",
    speakMood: 'wave',
  },
  {
    id: 'home-4',
    context: 'homepage',
    text: 'Glad to see you at Bikaner House, Agartala!',
    speakMood: 'greeting',
  },
  {
    id: 'home-5',
    context: 'homepage',
    text: 'Your everyday essentials are waiting right here!',
    speakMood: 'wave',
  },
  {
    id: 'home-6',
    context: 'homepage',
    text: 'Home delivery or free store pickup—you choose!',
    speakMood: 'greeting',
  },
  {
    id: 'home-7',
    context: 'homepage',
    text: 'Hello neighbour! Need groceries or daily needs?',
    speakMood: 'wave',
  },
  {
    id: 'home-8',
    context: 'homepage',
    text: 'Tap any everyday essential below to fill my bag!',
    speakMood: 'curious',
  },

  // Browsing / Shopping messages
  {
    id: 'browse-1',
    context: 'browsing',
    text: 'Looking for something special today?',
    speakMood: 'curious',
  },
  {
    id: 'browse-2',
    context: 'browsing',
    text: "Don't forget to check your shopping bag!",
    speakMood: 'greeting',
  },
  {
    id: 'browse-3',
    context: 'browsing',
    text: 'Need help finding a product? Just ask me!',
    speakMood: 'wave',
  },
  {
    id: 'browse-4',
    context: 'browsing',
    text: 'I can help you search across our full store list!',
    speakMood: 'curious',
  },
  {
    id: 'browse-5',
    context: 'browsing',
    text: 'Take your time browsing—I am right here to help!',
    speakMood: 'greeting',
  },
  {
    id: 'browse-6',
    context: 'browsing',
    text: 'Try the search bar to spot your favourite brands fast!',
    speakMood: 'curious',
  },

  // Product added reactions
  {
    id: 'added-1',
    context: 'product_added',
    text: 'Yay! Something new in your bag!',
    speakMood: 'happy',
  },
  {
    id: 'added-2',
    context: 'product_added',
    text: 'Great choice! Safely packed in your bag!',
    speakMood: 'happy',
  },
  {
    id: 'added-3',
    context: 'product_added',
    text: 'Nice pick! Your shopping bag is looking good!',
    speakMood: 'happy',
  },
  {
    id: 'added-4',
    context: 'product_added',
    text: 'Popped right into your bag—what shall we grab next?',
    speakMood: 'happy',
  },
  {
    id: 'added-5',
    context: 'product_added',
    text: 'Added! I love carrying your daily essentials!',
    speakMood: 'celebrate',
  },
  {
    id: 'added-6',
    context: 'product_added',
    text: 'Got it! Your bag count just went up!',
    speakMood: 'happy',
  },

  // Empty cart friendly reminders
  {
    id: 'empty-1',
    context: 'empty_cart',
    text: 'My bag is still light—ready to add your first item?',
    speakMood: 'curious',
  },
  {
    id: 'empty-2',
    context: 'empty_cart',
    text: 'Add any everyday product to watch my 3D bag fill up!',
    speakMood: 'wave',
  },
  {
    id: 'empty-3',
    context: 'empty_cart',
    text: 'Tea, noodles, soap, or biscuits? Let us start your list!',
    speakMood: 'greeting',
  },
  {
    id: 'empty-4',
    context: 'empty_cart',
    text: 'Your shopping bag is waiting for its first daily essential!',
    speakMood: 'curious',
  },

  // Cart filling up messages
  {
    id: 'filling-1',
    context: 'cart_filling',
    text: 'Your shopping bag is getting nicely full!',
    speakMood: 'happy',
  },
  {
    id: 'filling-2',
    context: 'cart_filling',
    text: 'Everything in your bag is ready whenever you want to check out!',
    speakMood: 'greeting',
  },
  {
    id: 'filling-3',
    context: 'cart_filling',
    text: 'Need anything else for the kitchen before checkout?',
    speakMood: 'curious',
  },
  {
    id: 'filling-4',
    context: 'cart_filling',
    text: 'Orders over ₹100 on products earn Bikaner Rewards points!',
    speakMood: 'happy',
  },

  // Checkout encouraging & non-intrusive messages
  {
    id: 'checkout-1',
    context: 'checkout',
    text: 'Almost done! Take your time reviewing your order.',
    speakMood: 'greeting',
  },
  {
    id: 'checkout-2',
    context: 'checkout',
    text: 'Store pickup at Krishna Nagar is always free!',
    speakMood: 'wave',
  },
  {
    id: 'checkout-3',
    context: 'checkout',
    text: 'Double-check your address or pickup slot—I will wait quietly!',
    speakMood: 'greeting',
  },

  // Rewards page messages
  {
    id: 'rewards-1',
    context: 'rewards',
    text: 'Keep shopping and earn Bikaner Rewards points!',
    speakMood: 'happy',
  },
  {
    id: 'rewards-2',
    context: 'rewards',
    text: 'Earn 1 point per ₹50 on eligible product orders above ₹100!',
    speakMood: 'greeting',
  },
  {
    id: 'rewards-3',
    context: 'rewards',
    text: 'Your reward points stay valid for 3 months from credit!',
    speakMood: 'happy',
  },
  {
    id: 'rewards-4',
    context: 'rewards',
    text: 'Every eligible grocery run helps grow your rewards balance!',
    speakMood: 'wave',
  },

  // AI chat opened messages
  {
    id: 'chat-1',
    context: 'chat_open',
    text: 'Need help? Just ask me anything about Bikaner House!',
    speakMood: 'wave',
  },
  {
    id: 'chat-2',
    context: 'chat_open',
    text: 'I can help you find products, hours, delivery, or rewards!',
    speakMood: 'greeting',
  },
  {
    id: 'chat-3',
    context: 'chat_open',
    text: 'Ask away—I am your friendly Bikaner House helper!',
    speakMood: 'happy',
  },
] as const;

/**
 * Removes expired entries older than 60 minutes to keep browser storage tidy.
 */
export function pruneExpiredDialogueHistory(
  history: DialogueHistoryMap,
  nowMs: number,
  cooldownMs: number = DIALOGUE_COOLDOWN_MS
): DialogueHistoryMap {
  const pruned: DialogueHistoryMap = {};
  for (const [id, ts] of Object.entries(history)) {
    if (typeof ts === 'number' && Number.isFinite(ts) && nowMs - ts < cooldownMs) {
      pruned[id] = ts;
    }
  }
  return pruned;
}

/**
 * Selects a context-appropriate dialogue message guaranteed NOT to have been shown
 * to this visitor within the last 60 minutes (1 hour).
 * Returns null if every eligible message in the context + fallback pool was shown within 1 hour.
 */
export function selectNextDialogueMessage(
  context: MascotDialogueContext,
  history: DialogueHistoryMap,
  nowMs: number,
  options?: {
    cooldownMs?: number;
    seedOffset?: number;
  }
): { entry: MascotDialogueEntry | null; nextHistory: DialogueHistoryMap } {
  const cooldownMs = options?.cooldownMs ?? DIALOGUE_COOLDOWN_MS;
  const pruned = pruneExpiredDialogueHistory(history, nowMs, cooldownMs);

  const isEligible = (entry: MascotDialogueEntry): boolean => {
    const lastShown = pruned[entry.id];
    return lastShown === undefined || nowMs - lastShown >= cooldownMs;
  };

  // Primary pool: exact context match
  const primaryPool = MASCOT_DIALOGUE_LIBRARY.filter(
    (entry) => entry.context === context && isEligible(entry)
  );

  // Secondary safe fallback if primary context was exhausted within the last hour
  const fallbackContexts: Record<MascotDialogueContext, MascotDialogueContext[]> = {
    homepage: ['browsing', 'empty_cart'],
    browsing: ['homepage', 'rewards'],
    product_added: ['cart_filling'],
    empty_cart: ['browsing', 'homepage'],
    cart_filling: ['browsing', 'rewards'],
    checkout: [],
    rewards: ['browsing'],
    chat_open: ['browsing'],
  };

  let candidatePool = primaryPool;
  if (candidatePool.length === 0) {
    const allowedFallbacks = fallbackContexts[context];
    candidatePool = MASCOT_DIALOGUE_LIBRARY.filter(
      (entry) => allowedFallbacks.includes(entry.context) && isEligible(entry)
    );
  }

  if (candidatePool.length === 0) {
    return { entry: null, nextHistory: pruned };
  }

  // Deterministic-friendly varied selection using seedOffset or current minute/count
  const index =
    Math.abs((options?.seedOffset ?? Math.floor(nowMs / 1000)) + Object.keys(pruned).length) %
    candidatePool.length;
  const chosen = candidatePool[index];

  return {
    entry: chosen,
    nextHistory: {
      ...pruned,
      [chosen.id]: nowMs,
    },
  };
}

/**
 * Safely reads persisted dialogue history from localStorage (survives page refreshes).
 */
export function readDialogueHistoryFromStorage(nowMs: number = Date.now()): DialogueHistoryMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(DIALOGUE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};
    return pruneExpiredDialogueHistory(parsed as DialogueHistoryMap, nowMs);
  } catch {
    return {};
  }
}

/**
 * Persists dialogue history safely to localStorage.
 */
export function writeDialogueHistoryToStorage(history: DialogueHistoryMap): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DIALOGUE_STORAGE_KEY, JSON.stringify(history));
  } catch {
    // Ignore storage quota or iframe restrictions gracefully
  }
}

/**
 * Checks whether the shopper is actively typing or interacting with a form field
 * so dialogue boxes never interrupt input or checkout.
 */
export function isUserBusyWithForm(activeElement: Element | null | undefined): boolean {
  if (!activeElement) return false;
  const tag = activeElement.tagName.toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    return true;
  }
  return (activeElement as HTMLElement).isContentEditable === true;
}
