import type { MascotActivityClip } from './mascotRoutineLogic';

/**
 * Nine distinct 3D facial expressions for the Bikaner House shopping-bag mascot.
 * Ensures the character feels alive and expressive — never stuck in a single frozen smile.
 */
export type MascotExpression =
  | 'happy'
  | 'excited'
  | 'curious'
  | 'thinking'
  | 'sad'
  | 'surprised'
  | 'sleepy'
  | 'working'
  | 'proud';

export const ALL_MASCOT_EXPRESSIONS: readonly {
  id: MascotExpression;
  label: string;
  shortNote: string;
}[] = [
  { id: 'happy', label: 'Happy', shortNote: 'Bright eyes & warm wide smile' },
  { id: 'excited', label: 'Excited', shortNote: 'Wide eyes, raised brows & joyful jump' },
  { id: 'curious', label: 'Curious', shortNote: 'Tilted head, raised brow & inquisitive look' },
  { id: 'thinking', label: 'Thinking', shortNote: 'Glove near chin, eyes glancing upwards' },
  { id: 'sad', label: 'Sad / Pout', shortNote: 'Lowered brows & cute gentle pout' },
  { id: 'surprised', label: 'Surprised', shortNote: 'Wide eyes & rounded open mouth' },
  { id: 'sleepy', label: 'Sleepy', shortNote: 'Half-closed eyelids & occasional yawn' },
  { id: 'working', label: 'Working', shortNote: 'Focused eyes & determined expression' },
  { id: 'proud', label: 'Proud', shortNote: 'Confident smile & gloves on waist' },
] as const;

export interface MascotCartReactionResult {
  expression: MascotExpression;
  triggerSpin: boolean;
  durationMs: number;
  bubbleHint: string | null;
}

/**
 * Resolves the mascot's emotional reaction when the real shopping cart changes.
 * - Item added (1st item): immediately happy bounce.
 * - Multiple items added (2+ items): increasingly excited / proud celebration.
 * - Item removed (still has items): brief curious / surprised reaction.
 * - Last item removed (back to 0): gentle surprised glance, then returns to empty bag.
 */
export function resolveCartDeltaReaction(
  prevCount: number,
  nextCount: number
): MascotCartReactionResult | null {
  if (nextCount === prevCount) return null;

  if (nextCount > prevCount) {
    if (nextCount >= 3) {
      return {
        expression: 'excited',
        triggerSpin: true,
        durationMs: 2200,
        bubbleHint: 'cart_filling',
      };
    }
    if (nextCount === 2) {
      return {
        expression: 'proud',
        triggerSpin: true,
        durationMs: 2000,
        bubbleHint: 'product_added',
      };
    }
    return {
      expression: 'happy',
      triggerSpin: true,
      durationMs: 1850,
      bubbleHint: 'product_added',
    };
  }

  // Cart item removed or decremented
  if (nextCount === 0) {
    return {
      expression: 'surprised',
      triggerSpin: false,
      durationMs: 1600,
      bubbleHint: null,
    };
  }

  return {
    expression: 'curious',
    triggerSpin: false,
    durationMs: 1500,
    bubbleHint: null,
  };
}

/**
 * Derives the natural resting facial expression from the active hourly activity clip,
 * cart state, and gentle elapsed cycle so the mascot is never stuck smiling forever.
 */
export function resolveAmbientExpression(input: {
  activityClip: MascotActivityClip | null;
  cartItemCount: number;
  elapsedSec: number;
  speakingToCustomer: boolean;
}): MascotExpression {
  const { activityClip, cartItemCount, elapsedSec, speakingToCustomer } = input;

  if (speakingToCustomer) {
    return cartItemCount >= 2 ? 'excited' : 'happy';
  }

  // Hourly employee activities drive authentic working/sleepy/focused expressions
  if (activityClip === 'sleep') return 'sleepy';
  if (
    activityClip === 'desk-laptop' ||
    activityClip === 'desk-audit' ||
    activityClip === 'desk-images' ||
    activityClip === 'desk-orders'
  ) {
    // Alternates subtly between focused working and brief thinking while reviewing
    const phase = Math.floor(elapsedSec / 9) % 4;
    return phase === 3 ? 'thinking' : 'working';
  }
  if (activityClip === 'organize-shelves' || activityClip === 'clean-desk') {
    return 'working';
  }
  if (activityClip === 'relax-read') {
    return Math.floor(elapsedSec / 11) % 3 === 0 ? 'sleepy' : 'curious';
  }
  if (activityClip === 'wake-stretch') {
    return Math.floor(elapsedSec / 8) % 2 === 0 ? 'sleepy' : 'happy';
  }
  if (activityClip === 'pack-order') {
    return 'proud';
  }
  if (activityClip === 'eat-snack' || activityClip === 'drink-tea') {
    return 'happy';
  }

  // When cart is empty and idle, cycle gently through curious, playful pout, thinking, and happy
  if (cartItemCount === 0) {
    const slot = Math.floor(elapsedSec / 7.5) % 4;
    if (slot === 0) return 'curious';
    if (slot === 1) return 'sad'; // Cute, gentle empty-bag pout — never guilt-tripping
    if (slot === 2) return 'thinking';
    return 'happy';
  }

  if (cartItemCount >= 3) return 'excited';
  if (cartItemCount === 2) return 'proud';
  return 'happy';
}

export interface EyeBlinkAndGazeState {
  /** 0 = fully open, 0.5 = half-closed sleepy, 1 = fully closed blink */
  eyelidClosure: number;
  /** Horizontal pupil offset (-1..1) */
  gazeX: number;
  /** Vertical pupil offset (-1..1) */
  gazeY: number;
  /** 0..1 yawn intensity (only active during sleepy cycles) */
  yawnWeight: number;
}

/**
 * Computes organic, non-mechanical eye blinking and natural gaze movement.
 * Uses irregular dual-harmonic blink cadence so blinks feel alive, never robotic.
 */
export function computeBlinkAndGaze(
  expression: MascotExpression,
  elapsedSec: number,
  speakingToCustomer: boolean
): EyeBlinkAndGazeState {
  // Irregular blink cadence (~3.4s - 5.1s between blinks, with occasional double blink)
  const period = expression === 'sleepy' ? 3.2 : 4.35;
  const phase = (elapsedSec + Math.sin(elapsedSec * 0.27) * 0.55) % period;
  const normalizedPhase = phase < 0 ? phase + period : phase;

  const blinkDuration = expression === 'sleepy' ? 0.34 : 0.14;
  const inPrimaryBlink = normalizedPhase > period - blinkDuration;
  const blinkWave = inPrimaryBlink
    ? Math.sin(((normalizedPhase - (period - blinkDuration)) / blinkDuration) * Math.PI)
    : 0;

  let baseClosure = 0;
  let yawnWeight = 0;

  if (expression === 'sleepy') {
    baseClosure = 0.52; // Half-closed drowsy eyes
    // Gentle occasional yawn every ~10 seconds
    const yawnCycle = elapsedSec % 10.5;
    if (yawnCycle > 7.4 && yawnCycle < 9.6) {
      yawnWeight = Math.sin(((yawnCycle - 7.4) / 2.2) * Math.PI);
    }
  } else if (expression === 'working') {
    baseClosure = 0.16; // Focused slight squint
  } else if (expression === 'sad') {
    baseClosure = 0.14;
  }

  const eyelidClosure = Math.min(1, Math.max(baseClosure, blinkWave));

  // Natural gaze target depending on expression & speaking state
  let gazeX = 0;
  let gazeY = 0;

  if (speakingToCustomer) {
    // Look warmly at the customer with micro eye contact shifts
    gazeX = Math.sin(elapsedSec * 0.9) * 0.12;
    gazeY = 0.05;
  } else if (expression === 'thinking') {
    // Eyes looking thoughtfully upward-right
    gazeX = 0.42 + Math.sin(elapsedSec * 0.7) * 0.1;
    gazeY = 0.58;
  } else if (expression === 'working') {
    // Scanning left-to-right slightly downward toward laptop/clipboard
    gazeX = Math.sin(elapsedSec * 2.1) * 0.45;
    gazeY = -0.35;
  } else if (expression === 'sad') {
    // Glancing subtly down toward its empty shopping bag
    gazeX = Math.sin(elapsedSec * 0.6) * 0.16;
    gazeY = -0.42;
  } else if (expression === 'curious') {
    // Looking around left and right inquisitively
    gazeX = Math.sin(elapsedSec * 1.15) * 0.62;
    gazeY = 0.15 + Math.cos(elapsedSec * 0.85) * 0.18;
  } else if (expression === 'excited' || expression === 'surprised') {
    gazeX = Math.sin(elapsedSec * 1.4) * 0.22;
    gazeY = 0.12;
  } else {
    // Organic ambient eye darts left/right while idle
    const lookSlot = Math.sin(elapsedSec * 0.65) + Math.sin(elapsedSec * 1.35) * 0.4;
    gazeX = Math.max(-0.55, Math.min(0.55, lookSlot * 0.35));
    gazeY = Math.sin(elapsedSec * 0.45) * 0.12;
  }

  return { eyelidClosure, gazeX, gazeY, yawnWeight };
}
