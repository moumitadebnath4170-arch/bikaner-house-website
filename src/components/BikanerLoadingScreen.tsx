import { useEffect, useMemo, useState } from 'react';
import { ASSETS, BUSINESS_INFO } from '../data/businessConfig';
import { HOMEPAGE_FEATURED_PRODUCTS } from '../data/featuredProducts';
import { BikanerMascot3DCanvas } from './BikanerMascot3DCanvas';

interface BikanerLoadingScreenProps {
  reducedMotion: boolean;
  onReady: () => void;
}

const LOADING_MESSAGES = [
  'Welcome to Bikaner House!',
  'Getting your shopping ready...',
  'Your everyday essentials are loading!',
] as const;

function preloadImage(src: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = () => resolve(); // Fail gracefully — never stall loading screen
    img.src = src;
  });
}

/**
 * Dedicated premium Bikaner House loading screen with the official logo and
 * genuine transparent 3D shopping-bag mascot welcoming customers into the store.
 * - Preloads essential homepage assets genuinely and transitions smoothly when ready.
 * - Never keeps customers waiting unnecessarily (hard 1.35s safety cap + instant Skip).
 * - Respects Light/Dark themes and reduced-motion preferences.
 */
export function BikanerLoadingScreen({ reducedMotion, onReady }: BikanerLoadingScreenProps) {
  const [progress, setProgress] = useState(18);
  const [fadingOut, setFadingOut] = useState(false);
  const [spinTick, setSpinTick] = useState(0);

  const welcomeMessage = useMemo(() => {
    const idx = Math.floor(Date.now() / 1000) % LOADING_MESSAGES.length;
    return LOADING_MESSAGES[idx];
  }, []);

  useEffect(() => {
    let active = true;
    const startMs = performance.now();

    // Gentle welcoming rotation right on entrance
    const spinTimer = window.setTimeout(() => {
      if (active && !reducedMotion) setSpinTick(1);
    }, 180);

    const essentialAssets = [
      ASSETS.logo,
      ...HOMEPAGE_FEATURED_PRODUCTS.map((p) => p.imageUrl),
    ];

    let loadedCount = 0;
    const loadPromises = essentialAssets.map((src) =>
      preloadImage(src).then(() => {
        loadedCount += 1;
        if (active) {
          const pct = Math.min(95, 20 + Math.round((loadedCount / essentialAssets.length) * 75));
          setProgress(pct);
        }
      })
    );

    const finishLoading = () => {
      if (!active) return;
      setProgress(100);
      setFadingOut(true);
      window.setTimeout(() => {
        if (active) onReady();
      }, reducedMotion ? 80 : 280);
    };

    // Safety cap so slow networks or offline assets never trap the shopper
    const maxTimeout = window.setTimeout(finishLoading, 1350);

    Promise.allSettled(loadPromises).then(() => {
      if (!active) return;
      const elapsed = performance.now() - startMs;
      const minReveal = reducedMotion ? 160 : 620;
      const remaining = Math.max(0, minReveal - elapsed);
      window.setTimeout(finishLoading, remaining);
    });

    return () => {
      active = false;
      window.clearTimeout(spinTimer);
      window.clearTimeout(maxTimeout);
    };
  }, [onReady, reducedMotion]);

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="bikaner-loading-screen"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-b from-white via-[#FFF9F6] to-[#F7F3F0] px-6 text-center transition-opacity duration-300 dark:from-[#101012] dark:via-[#141316] dark:to-[#181416] ${
        fadingOut ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="flex w-full max-w-sm flex-col items-center gap-4">
        {/* Official Bikaner House Logo */}
        <div className="h-16 w-28 overflow-hidden rounded-xl bg-white p-2 shadow-sm ring-1 ring-neutral-200 dark:ring-neutral-800">
          <img
            src={ASSETS.logo}
            alt="Bikaner House Official Logo"
            className="h-full w-full object-contain"
          />
        </div>

        {/* Free-Standing Transparent 3D Shopping-Bag Mascot Waving Warmly */}
        <div className="flex items-center justify-center bg-transparent">
          <BikanerMascot3DCanvas
            width={184}
            height={196}
            bagVisuals={[]}
            mood="wave"
            reducedMotion={reducedMotion}
            spinTrigger={spinTick}
            testId="loading-3d-mascot-canvas"
          />
        </div>

        {/* Welcome Message & Store Identity */}
        <div className="space-y-1">
          <h1 className="font-display text-lg font-bold tracking-tight text-[#202020] dark:text-white">
            {welcomeMessage}
          </h1>
          <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            {BUSINESS_INFO.name} · {BUSINESS_INFO.tagline}
          </p>
        </div>

        {/* Crisp Crimson Progress Bar */}
        <div className="w-56 space-y-2 pt-1">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
            <div
              className="h-full rounded-full bg-[#C62832] transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400">
            <span className="tabular-nums font-medium">{progress}%</span>
            <button
              type="button"
              onClick={onReady}
              className="font-semibold text-[#C62832] hover:underline"
            >
              Enter Store
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
