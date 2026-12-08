import type { CartItem } from './auditLogic';

export type MascotPageContext =
  | 'hero'
  | 'categories'
  | 'products'
  | 'cart'
  | 'checkout'
  | 'footer'
  | 'audit';

export type BagItemVisualKind =
  | 'dairy'
  | 'snack'
  | 'bakery'
  | 'beverage'
  | 'grocery'
  | 'chocolate'
  | 'personal'
  | 'household'
  | 'hotdrink'
  | 'default';

export interface BagItemVisual {
  productId: number;
  label: string;
  shortTag: string;
  quantity: number;
  kind: BagItemVisualKind;
  primaryColor: string;
  accentColor: string;
  offsetXPercent: number;
  offsetYPercent: number;
  rotateDeg: number;
  zIndex: number;
}

export interface MascotPositionInput {
  viewportWidth: number;
  viewportHeight: number;
  scrollProgress: number; // 0..1
  waypointIndex: number; // integer cycling smoothly
  pageContext: MascotPageContext;
  reducedMotion: boolean;
  chatOpen: boolean;
  focusRect?: {
    left: number;
    top: number;
    width: number;
    height: number;
  } | null;
}

export interface MascotTargetPose {
  x: number;
  y: number;
  width: number;
  height: number;
  tiltDeg: number;
  facingLeft: boolean;
  calm: boolean;
  zone: 'hero' | 'categories' | 'products' | 'footer' | 'cart' | 'checkout' | 'focus' | 'docked';
}

/**
 * Keeps mascot strictly within requested compact sizes:
 * - Desktop (>=768px): 88px tall (inside 75–100px target)
 * - Mobile (<768px): 62px tall (inside 55–70px target)
 * Aspect ratio preserves the exact cutout proportions (265x360 => ~0.736).
 */
export function getMascotDimensions(viewportWidth: number): {
  width: number;
  height: number;
  isMobile: boolean;
} {
  const isMobile = viewportWidth < 768;
  const height = isMobile ? 62 : 88;
  const width = Math.round(height * (265 / 360));
  return { width, height, isMobile };
}

function clamp(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.max(min, Math.min(max, value));
}

/**
 * Computes safe, non-obstructive viewport coordinates for the floating mascot.
 * - Never leaves visible screen bounds.
 * - Avoids sticky top header (>= 88px), mobile bottom bars, and centered product cards.
 * - Smoothly shifts with scroll progress, organic waypoint drift, page context, and product clicks.
 */
export function computeMascotTargetPosition(input: MascotPositionInput): MascotTargetPose {
  const { width, height, isMobile } = getMascotDimensions(input.viewportWidth);
  const safeTop = isMobile ? 96 : 92;
  const safeBottom = isMobile ? input.viewportHeight - height - 84 : input.viewportHeight - height - 28;
  const safeLeft = isMobile ? 10 : 12;
  const safeRight = input.viewportWidth - width - (isMobile ? 12 : 12);

  // When AI Chat is open: pause cleanly docked beside the compact chat window
  if (input.chatOpen) {
    return {
      x: clamp(safeRight - (isMobile ? 4 : 8), safeLeft, safeRight),
      y: clamp(safeBottom, safeTop, safeBottom),
      width,
      height,
      tiltDeg: 0,
      facingLeft: false,
      calm: true,
      zone: 'docked',
    };
  }

  // When Reduced Motion is active: remain mostly stationary in a safe, non-obstructive spot
  if (input.reducedMotion) {
    return {
      x: clamp(safeRight, safeLeft, safeRight),
      y: clamp(safeBottom - 8, safeTop, safeBottom),
      width,
      height,
      tiltDeg: 0,
      facingLeft: false,
      calm: true,
      zone: 'docked',
    };
  }

  // When a customer clicks/selects a product card: briefly glance/hover near an open side without covering the card
  if (input.focusRect && !isMobile) {
    const rect = input.focusRect;
    const roomRight = input.viewportWidth - (rect.left + rect.width);
    const roomLeft = rect.left;
    const goRight = roomRight >= width + 24 || roomRight >= roomLeft;

    const rawX = goRight ? rect.left + rect.width + 14 : rect.left - width - 14;
    const rawY = rect.top + Math.min(28, rect.height * 0.25);

    return {
      x: clamp(rawX, safeLeft, safeRight),
      y: clamp(rawY, safeTop, safeBottom),
      width,
      height,
      tiltDeg: goRight ? -7 : 7,
      facingLeft: goRight,
      calm: false,
      zone: 'focus',
    };
  }

  // Checkout page: calm, minimal drift in non-obstructive lower-right corner
  if (input.pageContext === 'checkout') {
    const gentleOffset = input.waypointIndex % 2 === 0 ? 0 : -10;
    return {
      x: clamp(safeRight, safeLeft, safeRight),
      y: clamp(safeBottom + gentleOffset, safeTop, safeBottom),
      width,
      height,
      tiltDeg: input.waypointIndex % 2 === 0 ? -2 : 2,
      facingLeft: false,
      calm: true,
      zone: 'checkout',
    };
  }

  // Cart page: float gently beside the cart summary area
  if (input.pageContext === 'cart') {
    const cartY = clamp(input.viewportHeight * 0.42 + (input.waypointIndex % 2 === 0 ? -18 : 16), safeTop, safeBottom);
    return {
      x: clamp(safeRight - (isMobile ? 0 : 4), safeLeft, safeRight),
      y: cartY,
      width,
      height,
      tiltDeg: input.waypointIndex % 2 === 0 ? -4 : 4,
      facingLeft: false,
      calm: false,
      zone: 'cart',
    };
  }

  const p = clamp(input.scrollProgress, 0, 1);

  // Mobile: tighter, gentle floating along safe right margin so tapping/scrolling is never impeded
  if (isMobile) {
    const mobileTrack = [
      { yRatio: 0.26, xInset: 2, tilt: -4 },
      { yRatio: 0.38, xInset: 8, tilt: 4 },
      { yRatio: 0.52, xInset: 4, tilt: -3 },
      { yRatio: 0.64, xInset: 10, tilt: 3 },
      { yRatio: 0.46, xInset: 6, tilt: -4 },
      { yRatio: 0.32, xInset: 8, tilt: 3 },
    ];
    const wp = mobileTrack[Math.abs(input.waypointIndex) % mobileTrack.length];
    const scrollBias = p * 0.22;
    const targetY = clamp(
      safeTop + (safeBottom - safeTop) * clamp(wp.yRatio + scrollBias, 0.08, 0.92),
      safeTop,
      safeBottom
    );
    return {
      x: clamp(safeRight - wp.xInset, safeLeft, safeRight),
      y: targetY,
      width,
      height,
      tiltDeg: wp.tilt,
      facingLeft: false,
      calm: false,
      zone: p < 0.16 ? 'hero' : p < 0.42 ? 'categories' : p < 0.82 ? 'products' : 'footer',
    };
  }

  // Desktop organic butterfly-like waypoint exploration strictly inside open outer gutters
  // Keeps centered max-w-7xl content, tab bars, product cards, prices & buttons completely unobstructed
  const hasWideGutters = input.viewportWidth >= 1360;
  const rightGutterX = safeRight;
  const rightInnerX = clamp(safeRight - (hasWideGutters ? 10 : 18), safeLeft, safeRight);
  const leftGutterX = safeLeft;

  if (p < 0.16) {
    // Top of page / Hero: float gracefully beside the right side of the hero banner (below header & nav tabs)
    const heroWaypoints = [
      { x: rightGutterX, yRatio: 0.54, tilt: -5 },
      { x: rightInnerX, yRatio: 0.64, tilt: 5 },
      { x: rightGutterX - 4, yRatio: 0.48, tilt: -4 },
      { x: rightInnerX, yRatio: 0.58, tilt: 6 },
    ];
    const wp = heroWaypoints[Math.abs(input.waypointIndex) % heroWaypoints.length];
    return {
      x: clamp(wp.x, safeLeft, safeRight),
      y: clamp(safeTop + (safeBottom - safeTop) * wp.yRatio, safeTop, safeBottom),
      width,
      height,
      tiltDeg: wp.tilt,
      facingLeft: false,
      calm: false,
      zone: 'hero',
    };
  }

  if (p < 0.42) {
    // Categories band: smoothly glide across nearby open side margins
    const catWaypoints = [
      { x: rightGutterX, yRatio: 0.44, tilt: 5, left: false },
      { x: hasWideGutters ? leftGutterX + 4 : rightInnerX, yRatio: 0.38, tilt: -5, left: hasWideGutters },
      { x: rightInnerX, yRatio: 0.56, tilt: 4, left: false },
      { x: rightGutterX - 4, yRatio: 0.34, tilt: -6, left: false },
    ];
    const wp = catWaypoints[Math.abs(input.waypointIndex) % catWaypoints.length];
    return {
      x: clamp(wp.x, safeLeft, safeRight),
      y: clamp(safeTop + (safeBottom - safeTop) * wp.yRatio, safeTop, safeBottom),
      width,
      height,
      tiltDeg: wp.tilt,
      facingLeft: wp.left,
      calm: false,
      zone: 'categories',
    };
  }

  if (p < 0.82) {
    // Product listings: accompany browsing smoothly along unobstructed outer side lanes
    const productWaypoints = [
      { x: rightGutterX, yRatio: 0.36, tilt: -5, left: false },
      { x: rightInnerX, yRatio: 0.60, tilt: 6, left: false },
      { x: hasWideGutters ? leftGutterX + 2 : rightGutterX - 8, yRatio: 0.46, tilt: -5, left: hasWideGutters },
      { x: rightGutterX - 4, yRatio: 0.72, tilt: 4, left: false },
      { x: rightInnerX, yRatio: 0.28, tilt: -6, left: false },
      { x: hasWideGutters ? leftGutterX + 6 : rightGutterX, yRatio: 0.64, tilt: 5, left: hasWideGutters },
    ];
    const wp = productWaypoints[Math.abs(input.waypointIndex) % productWaypoints.length];
    return {
      x: clamp(wp.x, safeLeft, safeRight),
      y: clamp(safeTop + (safeBottom - safeTop) * wp.yRatio, safeTop, safeBottom),
      width,
      height,
      tiltDeg: wp.tilt,
      facingLeft: wp.left,
      calm: false,
      zone: 'products',
    };
  }

  // Footer area: remain visible in upper/mid-right open margin without covering footer info
  const footerWaypoints = [
    { x: rightGutterX, yRatio: 0.30, tilt: -4 },
    { x: rightInnerX, yRatio: 0.40, tilt: 4 },
    { x: rightGutterX - 4, yRatio: 0.24, tilt: -3 },
  ];
  const wp = footerWaypoints[Math.abs(input.waypointIndex) % footerWaypoints.length];
  return {
    x: clamp(wp.x, safeLeft, safeRight),
    y: clamp(safeTop + (safeBottom - safeTop) * wp.yRatio, safeTop, safeBottom),
    width,
    height,
    tiltDeg: wp.tilt,
    facingLeft: false,
    calm: false,
    zone: 'footer',
  };
}

function classifyProductVisual(category: string, name: string): {
  kind: BagItemVisualKind;
  primaryColor: string;
  accentColor: string;
} {
  const text = `${category} ${name}`.toLowerCase();
  if (text.includes('dairy') || text.includes('milk') || text.includes('butter') || text.includes('ghee') || text.includes('paneer')) {
    return { kind: 'dairy', primaryColor: '#FEF3C7', accentColor: '#2563EB' };
  }
  if (text.includes('snack') || text.includes('bhujia') || text.includes('chips') || text.includes('namkeen')) {
    return { kind: 'snack', primaryColor: '#F59E0B', accentColor: '#B91C1C' };
  }
  if (text.includes('biscuit') || text.includes('cookie') || text.includes('bakery') || text.includes('bread') || text.includes('cake')) {
    return { kind: 'bakery', primaryColor: '#EA580C', accentColor: '#FEF3C7' };
  }
  if (text.includes('juice') || text.includes('cold') || text.includes('litchi') || text.includes('drink') || text.includes('soda')) {
    return { kind: 'beverage', primaryColor: '#10B981', accentColor: '#065F46' };
  }
  if (text.includes('chocolate') || text.includes('candy') || text.includes('cadbury')) {
    return { kind: 'chocolate', primaryColor: '#7C2D12', accentColor: '#FBBF24' };
  }
  if (text.includes('tea') || text.includes('coffee')) {
    return { kind: 'hotdrink', primaryColor: '#92400E', accentColor: '#FDE68A' };
  }
  if (text.includes('household') || text.includes('ariel') || text.includes('surf') || text.includes('detergent')) {
    return { kind: 'household', primaryColor: '#0284C7', accentColor: '#BAE6FD' };
  }
  if (text.includes('personal') || text.includes('shampoo') || text.includes('soap') || text.includes('cream') || text.includes('perfume')) {
    return { kind: 'personal', primaryColor: '#DB2777', accentColor: '#FBCFE8' };
  }
  if (text.includes('grocer') || text.includes('maggi') || text.includes('atta') || text.includes('dal') || text.includes('noodle')) {
    return { kind: 'grocery', primaryColor: '#EAB308', accentColor: '#C62832' };
  }
  return { kind: 'default', primaryColor: '#C62832', accentColor: '#FDE68A' };
}

/**
 * Derives the miniature item visuals nestled inside the floating mascot's open bag
 * strictly from the REAL cart contents (never random items).
 * Returns [] when cart is empty (State 1 & State 5).
 */
export function deriveMascotBagVisuals(cart: readonly CartItem[]): BagItemVisual[] {
  if (cart.length === 0) return [];

  // Layered slot offsets cleanly arranged along the upper bag opening behind the handle
  const slotLayouts: Array<{ x: number; y: number; rot: number; z: number }> = [
    { x: -16, y: 2, rot: -12, z: 2 },
    { x: 14, y: 4, rot: 11, z: 2 },
    { x: 0, y: -3, rot: -3, z: 3 },
    { x: -24, y: 7, rot: -18, z: 1 },
    { x: 24, y: 8, rot: 16, z: 1 },
  ];

  // Show up to 5 real distinct cart items in layered arrangement (newest on top)
  const visible = cart.slice(-5);

  return visible.map((entry, idx) => {
    const style = classifyProductVisual(entry.product.category, entry.product.name);
    const slot = slotLayouts[idx % slotLayouts.length];
    const firstWord = entry.product.name.split(/\s+/)[0] || 'Item';
    const shortTag = firstWord.slice(0, 5).toUpperCase();

    return {
      productId: entry.product.id,
      label: entry.product.name,
      shortTag,
      quantity: entry.quantity,
      kind: style.kind,
      primaryColor: style.primaryColor,
      accentColor: style.accentColor,
      offsetXPercent: slot.x,
      offsetYPercent: slot.y,
      rotateDeg: slot.rot,
      zIndex: slot.z,
    };
  });
}

// ============================================================================
// FREE-ROAMING ZERO-FIXED-POSITION STEERING ENGINE (Section 2 Requirements)
// ============================================================================

export interface ViewportRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface RoamingMascotState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetX: number;
  targetY: number;
  curveBias: number; // perpendicular curve sway (-1..1)
  pauseRemainingSec: number;
  spinTriggerCount: number;
  travelElapsedSec: number;
  regionLabel: 'left' | 'center' | 'right' | 'upper' | 'lower';
  seed: number;
}

export interface RoamingStepInput {
  state: RoamingMascotState;
  dtSec: number;
  viewportWidth: number;
  viewportHeight: number;
  mascotWidth: number;
  mascotHeight: number;
  obstacles: readonly ViewportRect[];
  calmMode: boolean; // slower & gentler on checkout
  scrollDeltaY: number;
}

function nextPrng(seed: number): { value: number; nextSeed: number } {
  const nextSeed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return { value: nextSeed / 4294967296, nextSeed };
}

function rectOverlapArea(a: ViewportRect, b: ViewportRect): number {
  const ox = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
  const oy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  return ox * oy;
}

function classifyRegion(
  x: number,
  y: number,
  viewportWidth: number,
  viewportHeight: number
): RoamingMascotState['regionLabel'] {
  if (x < viewportWidth * 0.3) return 'left';
  if (x > viewportWidth * 0.65) return 'right';
  if (y < viewportHeight * 0.35) return 'upper';
  if (y > viewportHeight * 0.65) return 'lower';
  return 'center';
}

/**
 * Picks a fresh controlled-random target anywhere across the visible screen
 * (left, center, right, upper, lower, diagonal) while favoring open space away from
 * interactive obstacle rectangles (buttons, forms, product prices, modals).
 */
export function pickNextFreeRoamingWaypoint(params: {
  currentX: number;
  currentY: number;
  viewportWidth: number;
  viewportHeight: number;
  mascotWidth: number;
  mascotHeight: number;
  obstacles: readonly ViewportRect[];
  seed: number;
}): { targetX: number; targetY: number; curveBias: number; nextSeed: number } {
  const isMobile = params.viewportWidth < 768;
  const minX = isMobile ? 10 : 18;
  const maxX = Math.max(minX, params.viewportWidth - params.mascotWidth - (isMobile ? 10 : 18));
  const minY = isMobile ? 86 : 84;
  const maxY = Math.max(minY, params.viewportHeight - params.mascotHeight - (isMobile ? 76 : 24));

  let s = params.seed >>> 0;
  let bestX = minX;
  let bestY = minY;
  let bestScore = -Infinity;

  // Evaluate 9 diverse candidates spanning the full viewport so the mascot truly roams
  // across left, center, right, upper, and lower open spaces (no fixed corner!)
  for (let i = 0; i < 9; i++) {
    const r1 = nextPrng(s);
    s = r1.nextSeed;
    const r2 = nextPrng(s);
    s = r2.nextSeed;

    const candX = minX + r1.value * (maxX - minX);
    const candY = minY + r2.value * (maxY - minY);
    const dist = Math.hypot(candX - params.currentX, candY - params.currentY);

    // Prefer genuine travel across the screen rather than hovering in the exact same corner
    const minDesiredDist = Math.min(params.viewportWidth, params.viewportHeight) * 0.24;
    let score = dist >= minDesiredDist ? 120 + dist * 0.08 : dist * 0.2;

    const candRect: ViewportRect = {
      left: candX - 8,
      top: candY - 8,
      right: candX + params.mascotWidth + 8,
      bottom: candY + params.mascotHeight + 8,
    };

    for (const obs of params.obstacles) {
      const overlap = rectOverlapArea(candRect, obs);
      if (overlap > 0) {
        score -= 220 + overlap * 0.05;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestX = candX;
      bestY = candY;
    }
  }

  const rCurve = nextPrng(s);
  const curveBias = (rCurve.value * 2 - 1) * 0.9;

  return {
    targetX: clamp(bestX, minX, maxX),
    targetY: clamp(bestY, minY, maxY),
    curveBias,
    nextSeed: rCurve.nextSeed,
  };
}

export function createInitialRoamingState(
  viewportWidth: number,
  viewportHeight: number,
  mascotWidth: number,
  mascotHeight: number,
  initialSeed = 42197
): RoamingMascotState {
  const isMobile = viewportWidth < 768;
  const startX = clamp(
    isMobile ? viewportWidth * 0.68 : viewportWidth * 0.14,
    14,
    Math.max(14, viewportWidth - mascotWidth - 14)
  );
  const startY = clamp(
    viewportHeight * 0.34,
    84,
    Math.max(84, viewportHeight - mascotHeight - 36)
  );
  const first = pickNextFreeRoamingWaypoint({
    currentX: startX,
    currentY: startY,
    viewportWidth,
    viewportHeight,
    mascotWidth,
    mascotHeight,
    obstacles: [],
    seed: initialSeed,
  });

  return {
    x: startX,
    y: startY,
    vx: 0,
    vy: 0,
    targetX: first.targetX,
    targetY: first.targetY,
    curveBias: first.curveBias,
    pauseRemainingSec: 0.4,
    spinTriggerCount: 0,
    travelElapsedSec: 0,
    regionLabel: classifyRegion(startX, startY, viewportWidth, viewportHeight),
    seed: first.nextSeed,
  };
}

/**
 * Advances the free-roaming mascot smoothly in curved paths with natural acceleration,
 * deceleration, occasional hovering pauses, occasional 360° spins, scroll responsiveness,
 * and smooth obstacle avoidance away from prices/buttons/forms.
 */
export function stepRoamingMascot(input: RoamingStepInput): RoamingMascotState {
  const dt = clamp(input.dtSec, 0.001, 0.12);
  const isMobile = input.viewportWidth < 768;
  const minX = isMobile ? 10 : 16;
  const maxX = Math.max(minX, input.viewportWidth - input.mascotWidth - (isMobile ? 10 : 16));
  const minY = isMobile ? 86 : 82;
  const maxY = Math.max(minY, input.viewportHeight - input.mascotHeight - (isMobile ? 74 : 24));

  let {
    x,
    y,
    vx,
    vy,
    targetX,
    targetY,
    curveBias,
    pauseRemainingSec,
    spinTriggerCount,
    travelElapsedSec,
    seed,
  } = input.state;

  // Gently react to page scrolling so mascot stays lively across the visible viewport
  if (Math.abs(input.scrollDeltaY) > 1) {
    vy += clamp(-input.scrollDeltaY * 0.35, -90, 90) * dt * 4;
    if (pauseRemainingSec > 0.25) {
      pauseRemainingSec = 0.2;
    }
  }

  // Clamp targets in case viewport resized
  targetX = clamp(targetX, minX, maxX);
  targetY = clamp(targetY, minY, maxY);

  const dx = targetX - x;
  const dy = targetY - y;
  const dist = Math.hypot(dx, dy);

  if (pauseRemainingSec > 0) {
    pauseRemainingSec = Math.max(0, pauseRemainingSec - dt);
    // Gentle damping while hovering in place
    const damp = Math.exp(-5.5 * dt);
    vx *= damp;
    vy *= damp;
  } else {
    travelElapsedSec += dt;
    const maxSpeed = input.calmMode ? 65 : isMobile ? 92 : 138;
    const arrivalRadius = 110;
    const desiredSpeed = dist < arrivalRadius ? maxSpeed * (dist / arrivalRadius) : maxSpeed;

    if (dist > 1) {
      const dirX = dx / dist;
      const dirY = dy / dist;
      // Add smooth perpendicular curve arc so paths bow like a butterfly instead of straight lines
      const arcStrength = Math.sin(clamp(dist / 260, 0, 1) * Math.PI) * curveBias * 0.42;
      const perpX = -dirY * arcStrength;
      const perpY = dirX * arcStrength;

      const steerVx = (dirX + perpX) * desiredSpeed;
      const steerVy = (dirY + perpY) * desiredSpeed;

      const accel = 1 - Math.exp(-(input.calmMode ? 2.2 : 3.2) * dt);
      vx += (steerVx - vx) * accel;
      vy += (steerVy - vy) * accel;
    }

    // Smooth obstacle repulsion away from interactive buttons/forms/product prices
    const cx = x + input.mascotWidth * 0.5;
    const cy = y + input.mascotHeight * 0.5;
    for (const obs of input.obstacles) {
      const nearestX = clamp(cx, obs.left, obs.right);
      const nearestY = clamp(cy, obs.top, obs.bottom);
      const sepX = cx - nearestX;
      const sepY = cy - nearestY;
      const sepDist = Math.hypot(sepX, sepY);
      const safeBuffer = Math.max(input.mascotWidth, input.mascotHeight) * 0.58;
      if (sepDist < safeBuffer) {
        const push = ((safeBuffer - sepDist) / safeBuffer) * 165;
        if (sepDist > 0.5) {
          vx += (sepX / sepDist) * push * dt * 2.4;
          vy += (sepY / sepDist) * push * dt * 2.4;
        } else {
          // Inside rect center: steer outward toward nearest viewport edge
          vx += (cx < input.viewportWidth * 0.5 ? -1 : 1) * 140 * dt * 2.4;
          vy -= 90 * dt * 2.4;
        }
      }
    }

    // Arrived at waypoint OR exceeded travel timeout -> brief pause & choose a brand new destination
    if (dist < 22 || travelElapsedSec > (input.calmMode ? 9 : 6.2)) {
      const rPause = nextPrng(seed);
      const rSpin = nextPrng(rPause.nextSeed);
      const nextWp = pickNextFreeRoamingWaypoint({
        currentX: x,
        currentY: y,
        viewportWidth: input.viewportWidth,
        viewportHeight: input.viewportHeight,
        mascotWidth: input.mascotWidth,
        mascotHeight: input.mascotHeight,
        obstacles: input.obstacles,
        seed: rSpin.nextSeed,
      });
      targetX = nextWp.targetX;
      targetY = nextWp.targetY;
      curveBias = nextWp.curveBias;
      pauseRemainingSec = input.calmMode
        ? 1.4 + rPause.value * 1.4
        : 0.45 + rPause.value * 0.95;
      if (rSpin.value > 0.52) {
        spinTriggerCount += 1;
      }
      travelElapsedSec = 0;
      seed = nextWp.nextSeed;
    }
  }

  x = clamp(x + vx * dt, minX, maxX);
  y = clamp(y + vy * dt, minY, maxY);

  // Reflect gently if hitting viewport boundaries
  if (x <= minX + 1 || x >= maxX - 1) vx *= -0.4;
  if (y <= minY + 1 || y >= maxY - 1) vy *= -0.4;

  return {
    x,
    y,
    vx,
    vy,
    targetX,
    targetY,
    curveBias,
    pauseRemainingSec,
    spinTriggerCount,
    travelElapsedSec,
    regionLabel: classifyRegion(x, y, input.viewportWidth, input.viewportHeight),
    seed,
  };
}

