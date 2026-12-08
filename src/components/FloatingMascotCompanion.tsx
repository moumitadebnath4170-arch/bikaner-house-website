import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Loader2, Mail, MessageCircle, Phone, Plus, Send, Sparkles, X } from 'lucide-react';
import { ASSETS, BUSINESS_INFO } from '../data/businessConfig';
import { resolveApiUrl } from '../services/backendConfig';
import { formatINR, getCartSummary, type CartItem, type PdfProduct } from '../utils/auditLogic';
import {
  createInitialRoamingState,
  deriveMascotBagVisuals,
  stepRoamingMascot,
  type MascotPageContext,
  type RoamingMascotState,
  type ViewportRect,
} from '../utils/floatingMascotLogic';
import {
  BikanerMascot3DCanvas,
  type Mascot3DMotionRefData,
} from './BikanerMascot3DCanvas';
import type { Mascot3DMood } from '../three/bikanerMascot3D';
import {
  getKolkataClock,
  getSmallRoamingMascotTask,
  type MascotActivityClip,
} from '../utils/mascotRoutineLogic';
import {
  resolveAmbientExpression,
  resolveCartDeltaReaction,
  type MascotExpression,
} from '../utils/mascotExpressionLogic';

export interface ProductFocusEvent {
  id: number;
  rect: { left: number; top: number; width: number; height: number };
}

export interface FlyToBagEvent {
  id: number;
  productName: string;
  category: string;
  fromX: number;
  fromY: number;
}

interface FloatingMascotCompanionProps {
  cart: readonly CartItem[];
  allProducts: readonly PdfProduct[];
  pageContext: MascotPageContext;
  chatOpen: boolean;
  onChatOpenChange: (open: boolean) => void;
  reducedMotionOverride: boolean;
  productFocusEvent: ProductFocusEvent | null;
  flyToBagEvent: FlyToBagEvent | null;
  celebrationTick: number;
  onAddProductFromChat: (product: PdfProduct, sourceRect?: DOMRect) => void;
}

interface ChatMessage {
  id: number;
  sender: 'bot' | 'user';
  text: string;
  matchedProducts?: PdfProduct[];
  isError?: boolean;
}

interface ActiveFlyParticle {
  id: number;
  label: string;
  fromX: number;
  fromY: number;
  midX: number;
  midY: number;
  toX: number;
  toY: number;
}

const INITIAL_GREETING =
  'Hello! Welcome to Bikaner House. How can I help you with your shopping today?';

function collectInteractiveObstacles(): ViewportRect[] {
  if (typeof document === 'undefined') return [];
  const selectors =
    '[role="dialog"], [data-testid="ai-chatbot-fab"], [data-testid="homepage-main-heading"], [data-testid="hero-mascot-dialogue-bubble"], [data-testid="homepage-mobile-search"], header input, header form, form button[type="submit"], form input, [data-testid="checkout-summary-card"]';
  const nodes = document.querySelectorAll(selectors);
  const rects: ViewportRect[] = [];
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  for (let i = 0; i < nodes.length && rects.length < 24; i++) {
    const el = nodes[i] as HTMLElement;
    if (el.closest('[data-testid="roaming-3d-mascot"]')) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 16 || r.height < 16) continue;
    if (r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) continue;
    rects.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
  }
  return rects;
}

/**
 * Free-Roaming Small 3D Bikaner House Mascot & Gemini AI Shopping Assistant.
 * - Uses the exact same genuine rigged Three.js 3D shopping-bag model on a 100% transparent background.
 * - ZERO fixed corner/edge position: roams freely across left, center, right, top, bottom, and diagonals.
 * - Uses curved organic paths, hovering pauses, occasional 360° spins, scroll response, and obstacle avoidance.
 * - Expressive 3D moods: wave, walk-air, idle, curious, happy, celebrate, greeting, thinking.
 * - Keeps z-30 behind modals/dialogs (z-50) with pointer-events-none outer wrapper.
 */
export function FloatingMascotCompanion({
  cart,
  allProducts,
  pageContext,
  chatOpen,
  onChatOpenChange,
  reducedMotionOverride,
  productFocusEvent,
  flyToBagEvent,
  celebrationTick,
  onAddProductFromChat,
}: FloatingMascotCompanionProps) {
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1440,
    height: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));
  const [tabHidden, setTabHidden] = useState(false);
  const [osReducedMotion, setOsReducedMotion] = useState(false);
  const [eventMood, setEventMood] = useState<Mascot3DMood | null>('wave');
  const [eventExpression, setEventExpression] = useState<MascotExpression | null>('happy');
  const [hoverMood, setHoverMood] = useState<Mascot3DMood>('walk-air');
  const [confirmToast, setConfirmToast] = useState<string | null>(null);
  const [flyParticles, setFlyParticles] = useState<ActiveFlyParticle[]>([]);
  const [roamingTask, setRoamingTask] = useState(() =>
    getSmallRoamingMascotTask(getKolkataClock().hour)
  );
  const [ambientTickSec, setAmbientTickSec] = useState(0);

  // Gemini AI Chat State
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 1, sender: 'bot', text: INITIAL_GREETING },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [escalationConfirmOpen, setEscalationConfirmOpen] = useState(false);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  const reducedMotion = reducedMotionOverride || osReducedMotion;
  const isMobile = viewport.width < 768;
  // Compact butterfly-like presence on phones so it never blocks products, categories, or controls
  const mascotWidth = isMobile ? 48 : 112;
  const mascotHeight = isMobile ? 54 : 122;
  const [mobileScrollY, setMobileScrollY] = useState(() =>
    typeof window !== 'undefined' ? window.scrollY : 0
  );

  const cartSummary = getCartSummary(cart);
  const prevCartCountRef = useRef(cartSummary.totalItems);
  const bagVisuals = useMemo(() => deriveMascotBagVisuals(cart), [cart]);

  // Direct DOM refs so 60Hz roaming never triggers React re-renders
  const containerRef = useRef<HTMLDivElement | null>(null);
  const roamingRef = useRef<RoamingMascotState>(
    createInitialRoamingState(viewport.width, viewport.height, mascotWidth, mascotHeight)
  );
  const motionRef = useRef<Mascot3DMotionRefData>({
    headingYaw: 0.14,
    bankRoll: 0,
    spinTrigger: 0,
  });
  const obstaclesRef = useRef<ViewportRect[]>([]);
  const scrollDeltaRef = useRef(0);
  const lastScrollYRef = useRef(typeof window !== 'undefined' ? window.scrollY : 0);

  // Brief welcoming wave when visitor first opens Bikaner House
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setEventMood((prev) => (prev === 'wave' ? null : prev));
      setEventExpression((prev) => (prev === 'happy' ? null : prev));
    }, 3000);
    return () => window.clearTimeout(timer);
  }, []);

  // Sync the SMALL ROAMING MASCOT'S OWN INDEPENDENT Asia/Kolkata hourly employee schedule
  useEffect(() => {
    const syncRoamingTask = () => {
      if (document.hidden) return;
      const nextTask = getSmallRoamingMascotTask(getKolkataClock().hour);
      setRoamingTask((prev) => (prev.hour === nextTask.hour && prev.clip === nextTask.clip ? prev : nextTask));
      setAmbientTickSec((s) => s + 10);
    };
    const timer = window.setInterval(syncRoamingTask, 10_000);
    return () => window.clearInterval(timer);
  }, []);

  // Emotional cart add/remove reactions for the small roaming mascot
  useEffect(() => {
    const reaction = resolveCartDeltaReaction(prevCartCountRef.current, cartSummary.totalItems);
    prevCartCountRef.current = cartSummary.totalItems;
    if (!reaction) return;
    setEventExpression(reaction.expression);
    if (reaction.expression === 'curious' || reaction.expression === 'surprised') {
      setEventMood(reaction.expression);
      const reset = window.setTimeout(() => {
        setEventMood(null);
        setEventExpression(null);
      }, reaction.durationMs);
      return () => window.clearTimeout(reset);
    }
    const resetExpr = window.setTimeout(() => setEventExpression(null), reaction.durationMs);
    return () => window.clearTimeout(resetExpr);
  }, [cartSummary.totalItems]);

  // OS reduced motion & tab visibility listeners
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setOsReducedMotion(mq.matches);
    const onMqChange = (e: MediaQueryListEvent) => setOsReducedMotion(e.matches);
    const onVisChange = () => setTabHidden(document.hidden);

    mq.addEventListener('change', onMqChange);
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      mq.removeEventListener('change', onMqChange);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, []);

  // Track viewport resize & passive scroll deltas
  useEffect(() => {
    const onResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };
    const onScroll = () => {
      const currentY = window.scrollY;
      scrollDeltaRef.current += currentY - lastScrollYRef.current;
      lastScrollYRef.current = currentY;
      setMobileScrollY(currentY);
    };
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  // Refresh obstacle rectangles every 550ms so mascot smoothly curves away from forms/modals/buttons
  useEffect(() => {
    obstaclesRef.current = collectInteractiveObstacles();
    const timer = window.setInterval(() => {
      if (!document.hidden) {
        obstaclesRef.current = collectInteractiveObstacles();
      }
    }, 550);
    return () => window.clearInterval(timer);
  }, [pageContext, chatOpen]);

  // Free-roaming continuous animation loop (updates DOM transform & 3D heading ref directly!)
  useEffect(() => {
    const applyDomPosition = (st: RoamingMascotState) => {
      const el = containerRef.current;
      if (!el) return;
      el.style.transform = `translate3d(${Math.round(st.x)}px, ${Math.round(st.y)}px, 0)`;
      el.dataset.mascotX = String(Math.round(st.x));
      el.dataset.mascotY = String(Math.round(st.y));
      el.dataset.mascotRegion = st.regionLabel;
    };

    // Clamp immediately on viewport resize (e.g. desktop -> mobile) so mascot never overlaps mobile center content
    const safeMinX = isMobile ? 10 : 12;
    const maxX = Math.max(safeMinX, viewport.width - mascotWidth - (isMobile ? 10 : 12));
    const safeMinY = isMobile ? Math.max(120, viewport.height - mascotHeight - 24) : 76;
    const maxY = Math.max(safeMinY, viewport.height - mascotHeight - (isMobile ? 10 : 16));
    if (
      roamingRef.current.x > maxX ||
      roamingRef.current.x < safeMinX ||
      roamingRef.current.y > maxY ||
      roamingRef.current.y < safeMinY
    ) {
      roamingRef.current = {
        ...roamingRef.current,
        x: Math.max(safeMinX, Math.min(maxX, roamingRef.current.x)),
        y: Math.max(safeMinY, Math.min(maxY, roamingRef.current.y)),
        targetX: Math.max(safeMinX, Math.min(maxX, roamingRef.current.targetX)),
        targetY: Math.max(safeMinY, Math.min(maxY, roamingRef.current.targetY)),
      };
    }

    applyDomPosition(roamingRef.current);

    if (reducedMotion || chatOpen || tabHidden) {
      motionRef.current.bankRoll = 0;
      return;
    }

    let timerId = 0;
    let lastTime = performance.now();
    let lastHoverFlag = false;
    let mobilePhase = 0;

    const tick = () => {
      const now = performance.now();
      const dtSec = Math.min(0.08, Math.max(0.016, (now - lastTime) / 1000));
      lastTime = now;

      const deltaY = scrollDeltaRef.current;
      scrollDeltaRef.current = 0;

      if (isMobile) {
        // Calm bottom-left mobile companion dock (never overlaps right-aligned Add buttons, links, or hero content)
        mobilePhase += dtSec;
        const laneX = 10;
        const laneBaseY = Math.max(120, viewport.height - mascotHeight - 12);
        const laneY = laneBaseY + Math.sin(mobilePhase * 1.4) * 3.5;
        const nextMobileState: RoamingMascotState = {
          ...roamingRef.current,
          x: laneX,
          y: laneY,
          vx: 0,
          vy: Math.cos(mobilePhase * 1.4) * 4,
          targetX: laneX,
          targetY: laneY,
          regionLabel: 'left',
        };
        roamingRef.current = nextMobileState;
        applyDomPosition(nextMobileState);
        motionRef.current.headingYaw += (0.22 - motionRef.current.headingYaw) * 0.1;
        motionRef.current.bankRoll += (0 - motionRef.current.bankRoll) * 0.12;
        timerId = window.setTimeout(tick, 45);
        return;
      }

      const nextState = stepRoamingMascot({
        state: roamingRef.current,
        dtSec,
        viewportWidth: viewport.width,
        viewportHeight: viewport.height,
        mascotWidth,
        mascotHeight,
        obstacles: obstaclesRef.current,
        calmMode: pageContext === 'checkout',
        scrollDeltaY: deltaY,
      });

      roamingRef.current = nextState;
      applyDomPosition(nextState);

      // Update 3D orientation smoothly based on travel direction (turn toward direction / face camera on hover)
      const speed = Math.hypot(nextState.vx, nextState.vy);
      const isHovering = nextState.pauseRemainingSec > 0.05 || speed < 14;
      if (isHovering !== lastHoverFlag) {
        lastHoverFlag = isHovering;
        setHoverMood(isHovering ? 'idle' : 'walk-air');
      }

      if (isHovering) {
        // Turn gently toward the shopper while hovering
        motionRef.current.headingYaw += (0.08 - motionRef.current.headingYaw) * 0.1;
        motionRef.current.bankRoll += (0 - motionRef.current.bankRoll) * 0.12;
      } else {
        // Turn naturally along horizontal travel direction (subtle 3D 3/4 view + bank tilt)
        const targetYaw = Math.max(-0.92, Math.min(0.92, (nextState.vx / 135) * 0.85));
        const targetBank = Math.max(-0.22, Math.min(0.22, -(nextState.vx / 135) * 0.16));
        motionRef.current.headingYaw += (targetYaw - motionRef.current.headingYaw) * 0.14;
        motionRef.current.bankRoll += (targetBank - motionRef.current.bankRoll) * 0.14;
      }

      if (nextState.spinTriggerCount > motionRef.current.spinTrigger) {
        motionRef.current.spinTrigger = nextState.spinTriggerCount;
      }

      timerId = window.setTimeout(tick, 32);
    };

    timerId = window.setTimeout(tick, 32);
    return () => window.clearTimeout(timerId);
  }, [viewport.width, viewport.height, mascotWidth, mascotHeight, reducedMotion, chatOpen, tabHidden, pageContext]);

  // Curious reaction when shopper clicks a product card (steers nearby without blocking the card)
  useEffect(() => {
    if (!productFocusEvent || chatOpen) return;
    const rect = productFocusEvent.rect;
    const rectRight = rect.left + rect.width;
    const goRight = viewport.width - rectRight >= mascotWidth + 24;
    const targetX = goRight
      ? Math.min(viewport.width - mascotWidth - 16, rectRight + 16)
      : Math.max(16, rect.left - mascotWidth - 16);
    const targetY = Math.max(84, Math.min(viewport.height - mascotHeight - 28, rect.top + 12));

    roamingRef.current = {
      ...roamingRef.current,
      targetX,
      targetY,
      pauseRemainingSec: 0,
      travelElapsedSec: 0,
    };

    setEventMood('curious');
    const clearTimer = window.setTimeout(() => {
      setEventMood((prev) => (prev === 'curious' ? null : prev));
    }, 1500);
    return () => window.clearTimeout(clearTimer);
  }, [productFocusEvent, chatOpen, viewport.width, viewport.height, mascotWidth, mascotHeight]);

  // Happy bounce + 360° spin + flying item particle when customer adds product to cart
  useEffect(() => {
    if (!flyToBagEvent) return;
    const current = roamingRef.current;
    const targetX = current.x + mascotWidth * 0.5;
    const targetY = current.y + mascotHeight * 0.25;

    if (!reducedMotion) {
      const particle: ActiveFlyParticle = {
        id: flyToBagEvent.id,
        label: flyToBagEvent.productName.split(/\s+/)[0]?.slice(0, 7) || 'Item',
        fromX: flyToBagEvent.fromX,
        fromY: flyToBagEvent.fromY,
        midX: (flyToBagEvent.fromX + targetX) / 2,
        midY: Math.min(flyToBagEvent.fromY, targetY) - 62,
        toX: targetX,
        toY: targetY,
      };
      setFlyParticles((prev) => [...prev.slice(-3), particle]);
      const clearParticle = window.setTimeout(() => {
        setFlyParticles((prev) => prev.filter((p) => p.id !== particle.id));
      }, 480);

      const moodDelay = window.setTimeout(() => {
        setEventMood('happy');
        setConfirmToast('+1 In 3D Bag');
        motionRef.current.spinTrigger += 1;
      }, 340);
      const resetMood = window.setTimeout(() => {
        setEventMood((prev) => (prev === 'happy' ? null : prev));
      }, 1500);
      const clearToast = window.setTimeout(() => setConfirmToast(null), 1750);

      return () => {
        window.clearTimeout(clearParticle);
        window.clearTimeout(moodDelay);
        window.clearTimeout(resetMood);
        window.clearTimeout(clearToast);
      };
    } else {
      setConfirmToast('+1 Added');
      const clearToast = window.setTimeout(() => setConfirmToast(null), 1300);
      return () => window.clearTimeout(clearToast);
    }
  }, [flyToBagEvent, reducedMotion, mascotWidth, mascotHeight]);

  // Celebratory dance & spin on order confirmation
  useEffect(() => {
    if (celebrationTick === 0) return;
    setEventMood('celebrate');
    if (!reducedMotion) {
      motionRef.current.spinTrigger += 1;
    }
    setConfirmToast('Order Confirmed!');
    const resetMood = window.setTimeout(() => {
      setEventMood((prev) => (prev === 'celebrate' ? null : prev));
    }, 2400);
    const clearToast = window.setTimeout(() => setConfirmToast(null), 2400);
    return () => {
      window.clearTimeout(resetMood);
      window.clearTimeout(clearToast);
    };
  }, [celebrationTick, reducedMotion]);

  // Auto-scroll chat drawer when messages update
  useEffect(() => {
    if (chatOpen && chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, chatOpen, chatLoading]);

  const sendChatMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || chatLoading) return;

    const userMsg: ChatMessage = {
      id: Date.now(),
      sender: 'user',
      text: trimmed,
    };
    const nextHistory = [...messages, userMsg].slice(-6).map((m) => ({
      sender: m.sender,
      text: m.text,
    }));

    setMessages((prev) => [...prev, userMsg]);
    setChatInput('');
    setChatLoading(true);

    const findLocalMatches = (query: string): PdfProduct[] => {
      const tokens = query
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((t) => t.length >= 2 && !['price', 'of', 'the', 'for', 'in', 'do', 'you', 'have', 'what', 'is'].includes(t));
      if (tokens.length === 0) return [];
      const matches: PdfProduct[] = [];
      for (const p of allProducts) {
        const hay = `${p.name} ${p.category}`.toLowerCase();
        if (tokens.some((t) => hay.includes(t))) {
          matches.push(p);
          if (matches.length >= 3) break;
        }
      }
      return matches;
    };

    try {
      const response = await fetch(resolveApiUrl('/api/chat'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory,
          cart: cart.map((c) => ({
            name: c.product.name,
            quantity: c.quantity,
            salePrice: c.product.salePrice,
          })),
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        const localMatches = findLocalMatches(trimmed);
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + 1,
            sender: 'bot',
            text:
              localMatches.length > 0
                ? `Live AI replies require the Bikaner House backend server (not active on static GitHub Pages). Here are matching items directly from our store catalogue — or click "Email Human Support" below to reach our team.`
                : `Live AI replies require the Bikaner House backend server (not active on static GitHub Pages). For verified help with products, Agartala home delivery (₹20 within 2 km), Free Store Pickup, or Bikaner Rewards, please call ${BUSINESS_INFO.phone} or click "Email Human Support" below.`,
            matchedProducts: localMatches.length > 0 ? localMatches : undefined,
          },
        ]);
        return;
      }

      const data = (await response.json()) as {
        reply?: string;
        error?: string;
        matchedProducts?: PdfProduct[];
      };

      if (!response.ok || !data.reply) {
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + 1,
            sender: 'bot',
            text:
              data.error ??
              `Unable to reach the Gemini shopping assistant right now. Please call ${BUSINESS_INFO.phone} or email ${BUSINESS_INFO.email}.`,
            matchedProducts: data.matchedProducts,
            isError: true,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + 1,
            sender: 'bot',
            text: data.reply!,
            matchedProducts: data.matchedProducts,
          },
        ]);
      }
    } catch {
      const localMatches = findLocalMatches(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: 'bot',
          text:
            localMatches.length > 0
              ? `Could not connect to the live AI backend right now. Here are verified catalogue matches from Bikaner House — or use "Email Human Support" below to contact ${BUSINESS_INFO.email}.`
              : `Could not connect to the live AI backend right now. Reach our Krishna Nagar store at ${BUSINESS_INFO.phone} or use "Email Human Support" below.`,
          matchedProducts: localMatches.length > 0 ? localMatches : undefined,
          isError: localMatches.length === 0,
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const productById = useMemo(
    () => new Map(allProducts.map((p) => [p.id, p])),
    [allProducts]
  );

  const hourlyActivityClip: MascotActivityClip = roamingTask.clip;
  const activeMood: Mascot3DMood = chatOpen
    ? chatLoading
      ? 'thinking'
      : 'greeting'
    : eventMood ?? hoverMood;

  const activeExpression: MascotExpression = chatOpen
    ? chatLoading
      ? 'thinking'
      : 'happy'
    : eventExpression ??
      resolveAmbientExpression({
        activityClip: hoverMood === 'idle' ? hourlyActivityClip : null,
        cartItemCount: cartSummary.totalItems,
        elapsedSec: ambientTickSec + 8,
        speakingToCustomer: false,
      });

  const hideRoamingOnHero = pageContext === 'hero' && mobileScrollY < 380;
  const isPaused = tabHidden || chatOpen || hideRoamingOnHero;

  return (
    <>
      {/* Flying Product Particles Travelling from Add-to-Cart Button into the 3D Mascot Bag */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
      >
        {flyParticles.map((particle) => {
          const style = {
            '--fly-from-x': `${particle.fromX}px`,
            '--fly-from-y': `${particle.fromY}px`,
            '--fly-mid-x': `${particle.midX}px`,
            '--fly-mid-y': `${particle.midY}px`,
            '--fly-to-x': `${particle.toX}px`,
            '--fly-to-y': `${particle.toY}px`,
          } as CSSProperties;

          return (
            <div
              key={particle.id}
              style={style}
              className="mascot-fly-particle fixed top-0 left-0 flex items-center gap-1 rounded-md bg-[#C62832] px-2 py-1 text-[10px] font-bold text-white shadow-md"
            >
              <Sparkles className="h-2.5 w-2.5" />
              <span>{particle.label}</span>
            </div>
          );
        })}
      </div>

      {/* Free-Roaming Transparent 3D Shopping-Bag Character (Independent Employee Routine; hidden on mobile while main Hero mascot is on screen) */}
      <div
        ref={containerRef}
        data-testid="roaming-3d-mascot"
        data-mascot-mood={activeMood}
        data-mascot-expression={activeExpression}
        data-mascot-task={roamingTask.title}
        data-mascot-cart-count={cartSummary.totalItems}
        data-mascot-paused={isPaused ? 'true' : 'false'}
        className={`pointer-events-none fixed top-0 left-0 z-30 select-none bg-transparent transition-opacity duration-200 ${
          chatOpen || hideRoamingOnHero ? 'opacity-0' : 'opacity-100'
        }`}
        style={{
          willChange: 'transform',
        }}
      >
        <button
          type="button"
          data-testid="floating-mascot-button"
          onClick={() => onChatOpenChange(!chatOpen)}
          aria-label={`Bikaner House roaming 3D mascot (${roamingTask.title}, ${cartSummary.totalItems} items in bag) — click to chat`}
          title={`Bikaner House 3D Mascot · ${roamingTask.title} · ${cartSummary.totalItems} item(s) in bag`}
          style={{ width: `${mascotWidth}px`, height: `${mascotHeight}px` }}
          className={`group relative flex cursor-pointer items-center justify-center bg-transparent p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C62832] ${
            hideRoamingOnHero ? 'pointer-events-none' : 'pointer-events-auto'
          }`}
        >
          {/* Brief Confirmation Toast when product lands in 3D bag */}
          {confirmToast && (
            <span className="mascot-confirm-pop pointer-events-none absolute -top-5 left-1/2 whitespace-nowrap rounded-md bg-[#C62832] px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
              {confirmToast}
            </span>
          )}

          {/* Real-Time Transparent Three.js 3D Mascot Canvas (Independent miniature workspace props on desktop hover) */}
          <BikanerMascot3DCanvas
            width={mascotWidth}
            height={mascotHeight}
            bagVisuals={bagVisuals}
            mood={activeMood}
            expression={activeExpression}
            activityClip={hourlyActivityClip}
            showWorkspaceProps={!isMobile && hoverMood === 'idle'}
            reducedMotion={reducedMotion}
            paused={isPaused}
            motionRef={motionRef}
            testId="roaming-3d-mascot-canvas"
          />

          {/* Compact Live Synchronized Cart Counter Tag (shows only count, no heavy box around mascot) */}
          <span
            data-testid="floating-mascot-count"
            className={`tabular-nums pointer-events-none absolute right-0.5 bottom-0.5 z-20 flex h-[17px] min-w-[17px] items-center justify-center rounded-full px-1 text-[9px] font-bold shadow-sm transition-colors ${
              cartSummary.totalItems > 0
                ? 'bg-[#C62832] text-white'
                : 'bg-[#202020]/80 text-white dark:bg-neutral-700'
            }`}
          >
            {cartSummary.totalItems}
          </span>
        </button>
      </div>

      {/* Dedicated Always-Visible Bottom-Right AI Chatbot Button (Decoupled from Roaming Mascot!) */}
      {!chatOpen && (
        <button
          type="button"
          data-testid="ai-chatbot-fab"
          onClick={() => onChatOpenChange(true)}
          aria-label="Open Bikaner House AI Shopping Assistant"
          className="fixed right-3 bottom-3 z-40 inline-flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-full bg-[#C62832] px-3 text-white shadow-lg ring-2 ring-white/90 transition hover:bg-[#A51E27] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#C62832]/40 dark:ring-[#161618] sm:right-5 sm:bottom-5 sm:h-12 sm:gap-2 sm:px-4"
        >
          <MessageCircle className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
          <span className="hidden text-xs font-bold tracking-tight sm:inline">
            Bikaner AI
          </span>
          {cartSummary.totalItems > 0 && (
            <span className="tabular-nums flex h-4 min-w-[16px] items-center justify-center rounded-full bg-white px-1 text-[10px] font-extrabold text-[#C62832]">
              {cartSummary.totalItems}
            </span>
          )}
        </button>
      )}

      {/* Compact Professional Gemini AI Shopping Assistant Window (Opens from Bottom-Right Button or Mascot) */}
      {chatOpen && (
        <aside
          role="dialog"
          aria-label="Bikaner House AI Shopping Assistant"
          data-testid="floating-mascot-chat-dialog"
          className="fixed right-3 bottom-3 z-50 flex w-[calc(100vw-24px)] max-w-[370px] flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl dark:border-neutral-800 dark:bg-[#161618] sm:right-6 sm:bottom-6"
        >
          {/* Chat Header featuring the Official Mascot */}
          <div className="flex items-center justify-between bg-[#C62832] px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 p-1">
                <img
                  src={ASSETS.mascotEmptyCutout}
                  alt="Bikaner House Mascot Assistant"
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <h2 className="truncate font-display text-xs font-bold text-white">
                  Bikaner House Assistant
                </h2>
                <p className="truncate text-[10px] text-white/85">
                  {cartSummary.totalItems > 0
                    ? `3D Bag synced · ${cartSummary.totalItems} item(s) · ${formatINR(cartSummary.subtotal)}`
                    : 'Powered by Gemini · 3,805-item PDF'}
                </p>
              </div>
            </div>
            <button
              type="button"
              data-testid="floating-mascot-chat-close"
              onClick={() => onChatOpenChange(false)}
              aria-label="Close assistant chat"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-white/90 transition hover:bg-white/15 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages Feed */}
          <div
            ref={chatScrollRef}
            className="max-h-[300px] min-h-[210px] space-y-3 overflow-y-auto bg-[#F8F8F9] p-3.5 text-xs dark:bg-[#111113]"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] whitespace-pre-line rounded-xl px-3 py-2 leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-[#C62832] text-white'
                      : msg.isError
                        ? 'border border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
                        : 'border border-neutral-200 bg-white text-[#202020] dark:border-neutral-800 dark:bg-[#1C1C20] dark:text-neutral-100'
                  }`}
                >
                  {msg.text}
                </div>

                {msg.matchedProducts && msg.matchedProducts.length > 0 && (
                  <div className="mt-1.5 w-[88%] space-y-1">
                    {msg.matchedProducts.slice(0, 3).map((mp) => {
                      const fullProduct = productById.get(mp.id) ?? mp;
                      const isBlocked = fullProduct.flags.some((f) =>
                        [
                          'SALE_EXCEEDS_MRP',
                          'ZERO_OR_MISSING_SALE',
                          'ZERO_OR_MISSING_MRP',
                          'NOT_FOR_SALE',
                          'GENERIC_PLACEHOLDER_NAME',
                          'BARCODE_ONLY_NAME',
                        ].includes(f)
                      );
                      return (
                        <div
                          key={mp.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-[11px] dark:border-neutral-800 dark:bg-[#1B1B1F]"
                        >
                          <div className="min-w-0">
                            <div className="truncate font-semibold text-[#202020] dark:text-white">
                              {fullProduct.name}
                            </div>
                            <div className="tabular-nums text-[10px] text-neutral-500 dark:text-neutral-400">
                              {formatINR(fullProduct.salePrice)} · MRP {formatINR(fullProduct.mrp)}
                            </div>
                          </div>
                          {!isBlocked && fullProduct.salePrice > 0 && (
                            <button
                              type="button"
                              onClick={(e) =>
                                onAddProductFromChat(
                                  fullProduct,
                                  e.currentTarget.getBoundingClientRect()
                                )
                              }
                              className="inline-flex shrink-0 items-center gap-0.5 rounded bg-[#C62832] px-2 py-1 text-[10px] font-semibold text-white hover:bg-[#A51E27]"
                            >
                              <Plus className="h-2.5 w-2.5" />
                              Add
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}

            {chatLoading && (
              <div className="flex items-center gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#C62832]" />
                <span>Checking Bikaner House catalogue…</span>
              </div>
            )}
          </div>

          {/* Quick Prompts + Composer */}
          <div className="border-t border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-[#161618]">
            <div className="mb-2 flex flex-wrap gap-1.5">
              {[
                'How do Bikaner Rewards work?',
                'Home delivery fee in Agartala?',
                'Price of Amul Butter?',
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={chatLoading}
                  onClick={() => void sendChatMessage(q)}
                  className="rounded-md border border-neutral-200 px-2 py-0.5 text-[10px] font-medium text-neutral-700 transition hover:border-[#C62832] hover:text-[#C62832] disabled:opacity-50 dark:border-neutral-700 dark:text-neutral-300"
                >
                  {q}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendChatMessage(chatInput);
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                data-testid="floating-mascot-chat-input"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask about products, rewards, delivery..."
                aria-label="Message Bikaner House AI assistant"
                className="flex-1 rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 text-xs text-[#202020] placeholder:text-neutral-400 focus:border-[#C62832] focus:outline-none dark:border-neutral-700 dark:bg-[#111113] dark:text-white"
              />
              <button
                type="submit"
                data-testid="floating-mascot-chat-send"
                disabled={chatLoading || !chatInput.trim()}
                aria-label="Send message to Bikaner House assistant"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#C62832] text-white transition hover:bg-[#A51E27] disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>

            {escalationConfirmOpen && (
              <div
                data-testid="chat-escalation-confirm"
                className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/35 dark:text-amber-200"
              >
                <p className="font-semibold">
                  Forward your question to Bikaner House human support ({BUSINESS_INFO.email})?
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <a
                    href={`mailto:${BUSINESS_INFO.email}?subject=${encodeURIComponent(
                      'Customer Support Request — Bikaner House'
                    )}&body=${encodeURIComponent(
                      `Hello Bikaner House Team,\n\nI would like human assistance with my enquiry:\n${
                        messages
                          .filter((m) => m.sender === 'user')
                          .slice(-2)
                          .map((m) => `- ${m.text}`)
                          .join('\n') || '(Please type your question here)'
                      }\n`
                    )}`}
                    onClick={() => setEscalationConfirmOpen(false)}
                    className="rounded-md bg-[#C62832] px-2.5 py-1 text-[10px] font-bold text-white hover:bg-[#A51E27]"
                  >
                    Yes, Open Email Draft
                  </a>
                  <button
                    type="button"
                    onClick={() => setEscalationConfirmOpen(false)}
                    className="rounded-md border border-neutral-300 px-2 py-1 text-[10px] font-semibold text-neutral-700 hover:bg-white dark:border-neutral-700 dark:text-neutral-200"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-[10px] text-neutral-500 dark:text-neutral-400">
              <span className="inline-flex items-center gap-1">
                <Phone className="h-2.5 w-2.5 text-[#C62832]" />
                {BUSINESS_INFO.phone}
              </span>
              <button
                type="button"
                data-testid="chat-email-support-trigger"
                onClick={() => setEscalationConfirmOpen((v) => !v)}
                className="inline-flex items-center gap-1 font-semibold text-[#C62832] hover:underline dark:text-[#F87171]"
              >
                <Mail className="h-2.5 w-2.5" />
                Email Human Support
              </button>
            </div>
          </div>
        </aside>
      )}
    </>
  );
}
