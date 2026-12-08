import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Clock, Download, MessageCircle, RotateCw, ShoppingCart, X } from 'lucide-react';
import { formatINR, getCartSummary, type CartItem } from '../utils/auditLogic';
import { deriveMascotBagVisuals, type BagItemVisual } from '../utils/floatingMascotLogic';
import {
  isUserBusyWithForm,
  readDialogueHistoryFromStorage,
  selectNextDialogueMessage,
  writeDialogueHistoryToStorage,
  type MascotDialogueContext,
  type MascotDialogueEntry,
} from '../utils/mascotDialogueLogic';
import {
  DAILY_MASCOT_SCHEDULE,
  getHourlyMascotTask,
  getKolkataClock,
  stepHourlyTransition,
  type ActivityTransitionState,
  type MascotActivityClip,
} from '../utils/mascotRoutineLogic';
import {
  ALL_MASCOT_EXPRESSIONS,
  resolveAmbientExpression,
  resolveCartDeltaReaction,
  type MascotExpression,
} from '../utils/mascotExpressionLogic';
import { BikanerMascot3DCanvas } from './BikanerMascot3DCanvas';
import type { Mascot3DMood } from '../three/bikanerMascot3D';

interface MascotCartVisualProps {
  cart: readonly CartItem[];
  reducedMotion?: boolean;
  compact?: boolean;
  /** Optional override for storyboard previews (never injects random items into live hero) */
  forceState?: 'empty' | 'filled';
  forcedSampleItems?: string[];
  /** Optional explicit mood preview (e.g. from Mascot Storyboard) */
  forcedMood?: Mascot3DMood;
  /** Optional explicit 9-state facial expression preview */
  forcedExpression?: MascotExpression | null;
  /** Optional explicit employee activity clip override (e.g. from Routine Inspector) */
  forcedActivityClip?: MascotActivityClip | null;
  /** Enables interactive talking speech bubble with strict 1-hour non-repetition memory */
  enableTalkingDialogue?: boolean;
  /** Position of the talking dialogue bubble relative to the 3D mascot ('bottom' puts mascot before dialogue on mobile) */
  dialoguePosition?: 'top' | 'bottom';
  /** Current storefront context for context-aware dialogue selection */
  dialogueContext?: MascotDialogueContext;
  /** Enables full 3D workspace props (mini desk, laptop, packing parcel) */
  showWorkspaceProps?: boolean;
  /** Optional export .GLB workflow button for 3D asset pipeline */
  showGlbExport?: boolean;
  /** Show subtle drag/spin control strip below the free-standing 3D character */
  showInteractiveControls?: boolean;
  /** Optional click handler to open AI Assistant chat */
  onOpenChat?: () => void;
  className?: string;
}

function buildPreviewBagVisuals(sampleLabels: readonly string[]): BagItemVisual[] {
  const palette: Array<{ kind: BagItemVisual['kind']; primary: string; accent: string }> = [
    { kind: 'dairy', primary: '#FEF3C7', accent: '#2563EB' },
    { kind: 'snack', primary: '#F59E0B', accent: '#B91C1C' },
    { kind: 'grocery', primary: '#EAB308', accent: '#C62832' },
    { kind: 'beverage', primary: '#10B981', accent: '#065F46' },
  ];
  return sampleLabels.slice(0, 4).map((label, idx) => {
    const p = palette[idx % palette.length];
    return {
      productId: 90000 + idx,
      label,
      shortTag: label.slice(0, 5).toUpperCase(),
      quantity: 1,
      kind: p.kind,
      primaryColor: p.primary,
      accentColor: p.accent,
      offsetXPercent: (idx - 1.5) * 14,
      offsetYPercent: 0,
      rotateDeg: (idx % 2 === 0 ? -1 : 1) * 8,
      zIndex: idx + 1,
    };
  });
}

function expressionToMood(expr: MascotExpression): Mascot3DMood {
  switch (expr) {
    case 'excited':
      return 'excited';
    case 'happy':
      return 'happy';
    case 'curious':
      return 'curious';
    case 'thinking':
      return 'thinking';
    case 'sad':
      return 'sad';
    case 'surprised':
      return 'surprised';
    case 'sleepy':
      return 'sleepy';
    case 'working':
      return 'working';
    case 'proud':
      return 'proud';
  }
}

/**
 * Large Homepage Hero & Storyboard 3D Mascot Showcase.
 * - Genuine rigged Three.js 3D shopping-bag character on a 100% transparent background.
 * - Smoothly transitions across all 9 facial expressions (happy, excited, curious, thinking,
 *   sad/pout, surprised, sleepy, working, proud) with organic eye blinking & pupil gaze.
 * - Runs a structured Asia/Kolkata 24-hour Bikaner House store-employee routine with animated 3D props.
 * - Displays context-aware themed speech bubbles with a persisted 60-minute non-repetition engine.
 * - Synchronized strictly with REAL cart items (empty cart => truly empty hollow 3D bag).
 */
export function MascotCartVisual({
  cart,
  reducedMotion = false,
  compact = false,
  forceState,
  forcedSampleItems,
  forcedMood,
  forcedExpression = null,
  forcedActivityClip,
  enableTalkingDialogue = false,
  dialoguePosition = 'top',
  dialogueContext = 'homepage',
  showWorkspaceProps = true,
  showGlbExport = false,
  showInteractiveControls = true,
  onOpenChat,
  className = '',
}: MascotCartVisualProps) {
  const summary = getCartSummary(cart);
  const effectiveStage =
    forceState === 'empty'
      ? 'empty'
      : forceState === 'filled'
        ? 'full'
        : summary.mascotStage;

  const isEmpty = effectiveStage === 'empty';
  const [cartReactionExpr, setCartReactionExpr] = useState<MascotExpression | null>(null);
  const [ambientElapsedSec, setAmbientElapsedSec] = useState(0);
  const [spinTrigger, setSpinTrigger] = useState(0);
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const prevCountRef = useRef(summary.totalItems);
  const glbExporterRef = useRef<(() => Promise<void>) | null>(null);
  const [exportingGlb, setExportingGlb] = useState(false);

  // Live Asia/Kolkata Hourly Employee Routine State (smoothly transitions at cycle boundaries)
  const [clockSnapshot, setClockSnapshot] = useState(() => getKolkataClock());
  const [routineState, setRoutineState] = useState<ActivityTransitionState>(() => ({
    activeTask: getHourlyMascotTask(getKolkataClock().hour),
    pendingTask: null,
    cycleElapsedSec: 0,
    minCycleDurationSec: 5.0,
  }));

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (document.hidden) return;
      const nextClock = getKolkataClock();
      setClockSnapshot(nextClock);
      setRoutineState((prev) => stepHourlyTransition(prev, nextClock.hour, 5.0));
      setAmbientElapsedSec((s) => s + 5);
    }, 5000);
    return () => window.clearInterval(interval);
  }, []);

  // Context-Aware Talking Dialogue State (with strict 1-hour localStorage non-repetition)
  const [activeDialogue, setActiveDialogue] = useState<MascotDialogueEntry | null>(null);
  const dialogueDismissRef = useRef<number>(0);

  const showContextualMessage = useCallback(
    (ctx: MascotDialogueContext, forceEvenIfBusy = false) => {
      if (!enableTalkingDialogue || compact) return;
      if (!forceEvenIfBusy && isUserBusyWithForm(document.activeElement)) return;
      if (ctx === 'checkout' && !forceEvenIfBusy) return;

      const now = Date.now();
      const currentHistory = readDialogueHistoryFromStorage(now);
      const { entry, nextHistory } = selectNextDialogueMessage(ctx, currentHistory, now);
      if (!entry) return;

      writeDialogueHistoryToStorage(nextHistory);
      setActiveDialogue(entry);

      window.clearTimeout(dialogueDismissRef.current);
      dialogueDismissRef.current = window.setTimeout(() => {
        setActiveDialogue(null);
      }, 5400);
    },
    [enableTalkingDialogue, compact]
  );

  // Initial welcome speech bubble shortly after homepage appears + calm periodic ambient check-ins
  // Automatically suppressed when inspecting explicit expressions or hourly clips in Storyboard
  useEffect(() => {
    if (!enableTalkingDialogue || compact || forcedExpression || forcedActivityClip) return;
    const initialTimer = window.setTimeout(() => {
      showContextualMessage(dialogueContext);
    }, 800);

    const periodicTimer = window.setInterval(() => {
      if (document.hidden) return;
      const ambientCtx: MascotDialogueContext =
        cart.length === 0 ? 'empty_cart' : 'cart_filling';
      showContextualMessage(ambientCtx);
    }, 28000);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(periodicTimer);
      window.clearTimeout(dialogueDismissRef.current);
    };
  }, [
    enableTalkingDialogue,
    compact,
    dialogueContext,
    cart.length,
    forcedExpression,
    forcedActivityClip,
    showContextualMessage,
  ]);

  // Clear active dialogue when inspecting an explicit routine clip or expression in Storyboard
  useEffect(() => {
    if (forcedActivityClip || forcedExpression) {
      setActiveDialogue(null);
      window.clearTimeout(dialogueDismissRef.current);
    }
  }, [forcedActivityClip, forcedExpression]);

  useEffect(() => {
    const onResize = () => setIsMobileViewport(window.innerWidth < 768);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Rich emotional reactions on cart add (happy -> proud -> excited) AND remove (curious -> surprised)
  useEffect(() => {
    if (forceState) return;
    const reaction = resolveCartDeltaReaction(prevCountRef.current, summary.totalItems);
    prevCountRef.current = summary.totalItems;
    if (!reaction) return;

    setCartReactionExpr(reaction.expression);
    if (reaction.triggerSpin && !reducedMotion) {
      setSpinTrigger((c) => c + 1);
    }
    if (enableTalkingDialogue && reaction.bubbleHint) {
      showContextualMessage(reaction.bubbleHint as MascotDialogueContext, true);
    }
    const timer = window.setTimeout(() => setCartReactionExpr(null), reaction.durationMs);
    return () => window.clearTimeout(timer);
  }, [summary.totalItems, reducedMotion, forceState, enableTalkingDialogue, showContextualMessage]);

  const bagVisuals = useMemo<BagItemVisual[]>(() => {
    if (forceState === 'empty') return [];
    if (forceState === 'filled') {
      return buildPreviewBagVisuals(
        forcedSampleItems && forcedSampleItems.length > 0
          ? forcedSampleItems
          : ['Tata Tea Gold 250g', 'Parle-G 250g', 'Maggi Noodles 420g']
      );
    }
    return deriveMascotBagVisuals(cart);
  }, [cart, forceState, forcedSampleItems]);

  const itemCount =
    forceState === 'empty'
      ? 0
      : forceState === 'filled'
        ? bagVisuals.length
        : summary.totalItems;

  const activeActivityClip: MascotActivityClip | null =
    forcedExpression
      ? null
      : forcedActivityClip !== undefined
        ? forcedActivityClip
        : forceState
          ? null
          : routineState.activeTask.clip;

  const isSpeaking = Boolean(activeDialogue) && !forcedExpression && !forcedActivityClip;

  const activeExpression: MascotExpression =
    forcedExpression ??
    cartReactionExpr ??
    resolveAmbientExpression({
      activityClip: activeActivityClip,
      cartItemCount: itemCount,
      elapsedSec: ambientElapsedSec,
      speakingToCustomer: isSpeaking,
    });

  const activeMood: Mascot3DMood =
    forcedMood ??
    (forcedExpression
      ? expressionToMood(forcedExpression)
      : cartReactionExpr
        ? expressionToMood(cartReactionExpr)
        : activeDialogue
          ? activeDialogue.speakMood
          : 'idle');

  const activeExpressionMeta = ALL_MASCOT_EXPRESSIONS.find((e) => e.id === activeExpression);

  const isMobileHeroCompact = dialoguePosition === 'bottom' && !compact;
  const canvasWidth = compact ? 185 : isMobileHeroCompact ? 156 : isMobileViewport ? 196 : 310;
  const canvasHeight = compact ? 195 : isMobileHeroCompact ? 150 : isMobileViewport ? 202 : 320;

  const handleRegisterExporter = useCallback((fn: (() => Promise<void>) | null) => {
    glbExporterRef.current = fn;
  }, []);

  const handleDownloadGlb = async () => {
    if (!glbExporterRef.current || exportingGlb) return;
    setExportingGlb(true);
    try {
      await glbExporterRef.current();
    } finally {
      setExportingGlb(false);
    }
  };

  const recentItemNames = useMemo(() => {
    if (forceState === 'filled' && forcedSampleItems) {
      return forcedSampleItems.slice(0, 3);
    }
    return cart.slice(-3).map((item) => {
      const shortName =
        item.product.name.length > 22
          ? `${item.product.name.slice(0, 21)}…`
          : item.product.name;
      return `${shortName} ×${item.quantity}`;
    });
  }, [cart, forceState, forcedSampleItems]);

  // Playful, friendly non-guilt-tripping default welcome/empty-bag prompt when dialogue is shown below mascot
  const displayBubbleText =
    activeDialogue?.text ??
    (dialoguePosition === 'bottom' && enableTalkingDialogue && !compact
      ? isEmpty
        ? activeExpression === 'sad'
          ? 'My shopping bag is light and ready whenever you want to explore daily essentials!'
          : 'Welcome to Bikaner House! Browse everyday groceries below or ask me for help.'
        : `Looking good! ${itemCount} ${itemCount === 1 ? 'item' : 'items'} neatly packed in your bag.`
      : null);

  const renderDialogueBubble = (pointerDir: 'down' | 'up') => {
    if (!enableTalkingDialogue || compact) return null;
    if (!displayBubbleText) {
      return pointerDir === 'down' ? <div className="mb-1 min-h-[44px] w-full max-w-[300px]" /> : null;
    }

    return (
      <div
        className={`${
          pointerDir === 'down' ? 'mb-1.5 max-w-[300px]' : '-mt-3 max-w-[304px]'
        } w-full transition-all duration-300`}
      >
        <div
          role="status"
          aria-live="polite"
          data-testid="hero-mascot-dialogue-bubble"
          data-dialogue-id={activeDialogue?.id ?? 'welcome-default'}
          className="relative rounded-2xl border border-[#C62832]/30 bg-white px-3.5 py-2 pr-7 text-center shadow-sm dark:border-[#C62832]/45 dark:bg-[#1E1E23]"
        >
          <p className="text-xs font-semibold leading-snug text-[#202020] dark:text-white">
            {displayBubbleText}
          </p>
          {activeDialogue && (
            <button
              type="button"
              aria-label="Dismiss mascot message"
              onClick={() => setActiveDialogue(null)}
              className="absolute top-1.5 right-1.5 rounded p-0.5 text-neutral-400 transition hover:text-[#C62832]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <span
            aria-hidden="true"
            className={`absolute left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 bg-white dark:bg-[#1E1E23] ${
              pointerDir === 'down'
                ? '-bottom-1.5 border-r border-b border-[#C62832]/30 dark:border-[#C62832]/45'
                : '-top-1.5 border-t border-l border-[#C62832]/30 dark:border-[#C62832]/45'
            }`}
          />
        </div>
      </div>
    );
  };

  return (
    <div
      className={`relative flex flex-col items-center justify-center ${className}`}
      data-testid="mascot-cart-visual"
      data-mascot-stage={effectiveStage}
      data-mascot-item-count={itemCount}
      data-mascot-expression={activeExpression}
      data-mascot-hourly-clip={activeActivityClip ?? 'none'}
    >
      {/* Top Dialogue Bubble (Desktop split hero) */}
      {dialoguePosition === 'top' && renderDialogueBubble('down')}

      {/* Free-standing transparent 3D WebGL Mascot (NO card, border, white rectangle, or circular backdrop) */}
      <div
        className={`relative flex items-center justify-center bg-transparent ${
          isMobileHeroCompact ? '-mt-2 -mb-1' : ''
        }`}
      >
        <BikanerMascot3DCanvas
          width={canvasWidth}
          height={canvasHeight}
          bagVisuals={bagVisuals}
          mood={activeMood}
          expression={activeExpression}
          activityClip={activeActivityClip}
          showWorkspaceProps={showWorkspaceProps}
          speakingToCustomer={isSpeaking}
          reducedMotion={reducedMotion}
          spinTrigger={spinTrigger}
          interactiveOrbit={!compact}
          onRegisterGlbExporter={showGlbExport ? handleRegisterExporter : undefined}
          testId={compact ? 'hero-3d-mascot-compact' : 'hero-3d-mascot-canvas'}
        />
      </div>

      {/* Bottom Dialogue Bubble (Mobile hero: Main 3D Mascot -> Mascot Dialogue -> Heading) */}
      {dialoguePosition === 'bottom' && renderDialogueBubble('up')}

      {/* Clean Nearby Routine, Expression & Cart Summary Strip (Compact single-line on mobile so heading stays close) */}
      <div
        className={`flex w-full max-w-[330px] flex-col items-center text-center ${
          isMobileHeroCompact ? 'mt-1.5 gap-1' : 'mt-1 gap-1'
        }`}
      >
        {/* Live Asia/Kolkata Hourly Character Activity & Cart Readout */}
        {isMobileHeroCompact ? (
          <div
            data-testid="mascot-hourly-status"
            className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[11px] text-neutral-600 dark:text-neutral-300"
          >
            <span className="inline-flex items-center gap-1 font-medium text-[#202020] dark:text-white">
              <Clock className="h-3 w-3 text-[#C62832]" />
              {routineState.activeTask.title}
            </span>
            <span aria-hidden="true" className="text-neutral-300 dark:text-neutral-600">
              ·
            </span>
            <span
              className={`tabular-nums inline-flex items-center gap-1 font-semibold ${
                isEmpty ? 'text-neutral-600 dark:text-neutral-300' : 'text-[#C62832] dark:text-[#F87171]'
              }`}
            >
              <ShoppingCart className="h-3 w-3" />
              {itemCount} {itemCount === 1 ? 'item' : 'items'}
              {!isEmpty ? ` (${formatINR(summary.subtotal)})` : ''}
            </span>
          </div>
        ) : (
          <>
            {!forceState && !compact && (
              <div
                data-testid="mascot-hourly-status"
                className="inline-flex flex-wrap items-center justify-center gap-1.5 text-[11px] text-neutral-600 dark:text-neutral-300"
              >
                <Clock className="h-3 w-3 text-[#C62832]" />
                <span className="tabular-nums font-semibold">
                  {forcedExpression
                    ? `Mood: ${activeExpressionMeta?.label ?? activeExpression}`
                    : forcedActivityClip
                      ? 'Preview Mode'
                      : clockSnapshot.formattedTime}
                </span>
                <span className="text-neutral-300 dark:text-neutral-600">·</span>
                <span className="font-medium text-[#202020] dark:text-white">
                  {forcedExpression
                    ? activeExpressionMeta?.shortNote
                    : forcedActivityClip
                      ? (DAILY_MASCOT_SCHEDULE.find((s) => s.clip === forcedActivityClip)?.title ??
                        routineState.activeTask.title)
                      : routineState.activeTask.title}
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
              <span
                className={`inline-flex items-center gap-1.5 font-semibold ${
                  isEmpty
                    ? 'text-neutral-600 dark:text-neutral-300'
                    : 'text-[#C62832] dark:text-[#F87171]'
                }`}
              >
                <ShoppingCart className="h-3.5 w-3.5" />
                <span className="tabular-nums">
                  {itemCount} {itemCount === 1 ? 'item' : 'items'} in 3D bag
                </span>
              </span>
              {!forceState && !isEmpty && (
                <span className="tabular-nums font-bold text-[#202020] dark:text-white">
                  · {formatINR(summary.subtotal)}
                </span>
              )}
            </div>
          </>
        )}

        {/* Real cart item names synced cleanly below */}
        {!isEmpty && recentItemNames.length > 0 && !compact && !isMobileHeroCompact && (
          <div className="flex flex-wrap justify-center gap-1.5 pt-0.5">
            {recentItemNames.map((label, idx) => (
              <span
                key={`${label}-${idx}`}
                className="rounded-md bg-neutral-100 px-2 py-0.5 text-[10px] font-medium text-neutral-700 dark:bg-neutral-800/90 dark:text-neutral-200"
              >
                {label}
              </span>
            ))}
          </div>
        )}

        {/* Lightweight 360° Spin, Talk, & optional .GLB export actions */}
        {showInteractiveControls && !compact && (
          <div className={`flex flex-wrap items-center justify-center gap-1.5 ${isMobileHeroCompact ? 'mt-0.5' : 'mt-1'}`}>
            <button
              type="button"
              data-testid="hero-mascot-spin-button"
              onClick={() => setSpinTrigger((c) => c + 1)}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-neutral-700 transition hover:border-[#C62832] hover:text-[#C62832] dark:border-neutral-700 dark:bg-[#1B1B1F] dark:text-neutral-200 whitespace-nowrap"
            >
              <RotateCw className="h-3 w-3" />
              Spin 360°
            </button>
            {enableTalkingDialogue && (
              <button
                type="button"
                data-testid="hero-mascot-talk-button"
                onClick={() =>
                  showContextualMessage(cart.length > 0 ? 'cart_filling' : 'browsing', true)
                }
                className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-neutral-700 transition hover:border-[#C62832] hover:text-[#C62832] dark:border-neutral-700 dark:bg-[#1B1B1F] dark:text-neutral-200 whitespace-nowrap"
              >
                <MessageCircle className="h-3 w-3 text-[#C62832]" />
                Say Hi
              </button>
            )}
            {onOpenChat && !isMobileHeroCompact && (
              <button
                type="button"
                onClick={onOpenChat}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[#C62832]/40 bg-[#C62832]/5 px-2.5 py-1 text-[11px] font-semibold text-[#C62832] transition hover:bg-[#C62832] hover:text-white dark:text-[#F87171] whitespace-nowrap"
              >
                Ask AI
              </button>
            )}
            {showGlbExport && (
              <button
                type="button"
                data-testid="export-mascot-glb-button"
                disabled={exportingGlb}
                onClick={() => void handleDownloadGlb()}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[#C62832]/40 bg-[#C62832]/5 px-2.5 py-1 text-[11px] font-semibold text-[#C62832] transition hover:bg-[#C62832] hover:text-white disabled:opacity-50 dark:text-[#F87171] whitespace-nowrap"
              >
                <Download className="h-3 w-3" />
                {exportingGlb ? 'Exporting…' : 'Export .GLB Rig'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
