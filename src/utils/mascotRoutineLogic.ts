export type MascotActivityClip =
  | 'wake-stretch'
  | 'prepare-work'
  | 'organize-shelves'
  | 'desk-laptop'
  | 'desk-audit'
  | 'desk-images'
  | 'eat-snack'
  | 'desk-orders'
  | 'drink-tea'
  | 'pack-order'
  | 'clean-desk'
  | 'relax-read'
  | 'sleep';

export type MascotShiftPeriod = 'morning' | 'midday' | 'afternoon' | 'evening' | 'night';

export interface HourlyMascotTask {
  /** Hour in 24-hour Asia/Kolkata time (0–23) */
  hour: number;
  /** Human-readable hour label (e.g. "9 AM") */
  hourLabel: string;
  /** Friendly employee routine title */
  title: string;
  /** Short ambient character description (purely character storytelling) */
  activityNote: string;
  /** 3D rigged animation clip + prop bundle */
  clip: MascotActivityClip;
  /** Part of day for subtle visual pacing */
  period: MascotShiftPeriod;
}

export interface KolkataClockSnapshot {
  hour: number;
  minute: number;
  second: number;
  formattedTime: string;
}

/**
 * Full 24-hour daily employee routine for the Bikaner House 3D mascot.
 * All entries represent ambient character storytelling and 3D animations—
 * they never fabricate backend inventory audits or order modifications.
 */
export const DAILY_MASCOT_SCHEDULE: readonly HourlyMascotTask[] = [
  {
    hour: 0,
    hourLabel: '12 AM',
    title: 'Fast asleep after closing',
    activityNote: 'Resting peacefully after a busy day at Bikaner House',
    clip: 'sleep',
    period: 'night',
  },
  {
    hour: 1,
    hourLabel: '1 AM',
    title: 'Dreaming of fresh groceries',
    activityNote: 'Snoozing softly with calm breathing animation',
    clip: 'sleep',
    period: 'night',
  },
  {
    hour: 2,
    hourLabel: '2 AM',
    title: 'Deep night nap',
    activityNote: 'Recharging energy for tomorrow’s morning shift',
    clip: 'sleep',
    period: 'night',
  },
  {
    hour: 3,
    hourLabel: '3 AM',
    title: 'Peaceful store sleep',
    activityNote: 'Quiet overnight rest while the store is closed',
    clip: 'sleep',
    period: 'night',
  },
  {
    hour: 4,
    hourLabel: '4 AM',
    title: 'Early dawn snooze',
    activityNote: 'Resting lightly before sunrise in Agartala',
    clip: 'sleep',
    period: 'night',
  },
  {
    hour: 5,
    hourLabel: '5 AM',
    title: 'Almost morning rest',
    activityNote: 'Final few winks before starting the morning routine',
    clip: 'sleep',
    period: 'night',
  },
  {
    hour: 6,
    hourLabel: '6 AM',
    title: 'Waking up and stretching',
    activityNote: 'Big cheerful morning stretch to start the day',
    clip: 'wake-stretch',
    period: 'morning',
  },
  {
    hour: 7,
    hourLabel: '7 AM',
    title: 'Preparing for work',
    activityNote: 'Freshening up and getting ready for the morning shift',
    clip: 'prepare-work',
    period: 'morning',
  },
  {
    hour: 8,
    hourLabel: '8 AM',
    title: 'Organising grocery products',
    activityNote: 'Arranging virtual shelves and checking the aisles',
    clip: 'organize-shelves',
    period: 'morning',
  },
  {
    hour: 9,
    hourLabel: '9 AM',
    title: 'Checking stock on laptop',
    activityNote: 'Sitting at the mini store desk typing on the laptop',
    clip: 'desk-laptop',
    period: 'morning',
  },
  {
    hour: 10,
    hourLabel: '10 AM',
    title: 'Auditing product information',
    activityNote: 'Reviewing product notes and prices on the virtual desk',
    clip: 'desk-audit',
    period: 'morning',
  },
  {
    hour: 11,
    hourLabel: '11 AM',
    title: 'Reviewing product images',
    activityNote: 'Inspecting and tidying product thumbnails on the laptop',
    clip: 'desk-images',
    period: 'morning',
  },
  {
    hour: 12,
    hourLabel: '12 PM',
    title: 'Taking a food break',
    activityNote: 'Enjoying a quick midday biscuit snack break',
    clip: 'eat-snack',
    period: 'midday',
  },
  {
    hour: 13,
    hourLabel: '1 PM',
    title: 'Checking customer orders',
    activityNote: 'Looking over the virtual order screen at the desk',
    clip: 'desk-orders',
    period: 'midday',
  },
  {
    hour: 14,
    hourLabel: '2 PM',
    title: 'Organising product categories',
    activityNote: 'Holding a mini checklist to keep aisles tidy',
    clip: 'organize-shelves',
    period: 'afternoon',
  },
  {
    hour: 15,
    hourLabel: '3 PM',
    title: 'Preparing product listings',
    activityNote: 'Working happily at the laptop on store listings',
    clip: 'desk-laptop',
    period: 'afternoon',
  },
  {
    hour: 16,
    hourLabel: '4 PM',
    title: 'Drinking evening tea',
    activityNote: 'Sipping a warm cup of Agartala evening chai',
    clip: 'drink-tea',
    period: 'afternoon',
  },
  {
    hour: 17,
    hourLabel: '5 PM',
    title: 'Packing a customer order',
    activityNote: 'Carefully placing everyday items into a shopping bag',
    clip: 'pack-order',
    period: 'afternoon',
  },
  {
    hour: 18,
    hourLabel: '6 PM',
    title: 'Reviewing store inventory',
    activityNote: 'Checking evening aisle readiness on the desk laptop',
    clip: 'desk-audit',
    period: 'evening',
  },
  {
    hour: 19,
    hourLabel: '7 PM',
    title: 'Organising the virtual store',
    activityNote: 'Keeping the evening shopping floor neat and welcoming',
    clip: 'organize-shelves',
    period: 'evening',
  },
  {
    hour: 20,
    hourLabel: '8 PM',
    title: 'Reviewing daily activities',
    activityNote: 'Wrapping up the day’s virtual notes at the desk',
    clip: 'desk-laptop',
    period: 'evening',
  },
  {
    hour: 21,
    hourLabel: '9 PM',
    title: 'Cleaning the virtual work desk',
    activityNote: 'Dusting and tidying the little workspace before closing',
    clip: 'clean-desk',
    period: 'evening',
  },
  {
    hour: 22,
    hourLabel: '10 PM',
    title: 'Relaxing before closing',
    activityNote: 'Taking a calm breather with a quick evening read',
    clip: 'relax-read',
    period: 'evening',
  },
  {
    hour: 23,
    hourLabel: '11 PM',
    title: 'Resting and sleeping',
    activityNote: 'Store closed for the night—catching peaceful Zzzs',
    clip: 'sleep',
    period: 'night',
  },
] as const;

/**
 * Extracts exact current local time in Asia/Kolkata (IST, UTC+5:30).
 */
export function getKolkataClock(now: Date = new Date()): KolkataClockSnapshot {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(now);
  const readPart = (type: string): number => {
    const raw = parts.find((p) => p.type === type)?.value ?? '0';
    const num = Number.parseInt(raw, 10);
    return Number.isFinite(num) ? num : 0;
  };

  const hour = readPart('hour') % 24;
  const minute = readPart('minute') % 60;
  const second = readPart('second') % 60;

  const ampm = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  const formattedTime = `${hour12}:${String(minute).padStart(2, '0')} ${ampm} IST`;

  return { hour, minute, second, formattedTime };
}

/**
 * Returns the scheduled hourly mascot activity for a given 0–23 hour (Large Homepage Mascot).
 */
export function getHourlyMascotTask(hour: number): HourlyMascotTask {
  const normalized = ((Math.floor(hour) % 24) + 24) % 24;
  return DAILY_MASCOT_SCHEDULE[normalized] ?? DAILY_MASCOT_SCHEDULE[9];
}

/**
 * Independent hourly activity schedule for the SMALL roaming Bikaner House mascot.
 * Ensures the small roaming character performs its own separate employee tasks
 * (mini laptop desk, stock clipboard, image checks, snack break, cleaning cloth, sleeping)
 * rather than mirroring the exact same task as the large homepage mascot.
 */
const SMALL_MASCOT_TASK_BY_HOUR: Record<number, Omit<HourlyMascotTask, 'hour' | 'hourLabel'>> = {
  0: { title: 'Tiny overnight nap', activityNote: 'Sleeping quietly with rising Zs', clip: 'sleep', period: 'night' },
  1: { title: 'Resting after shift', activityNote: 'Calm breathing sleep cycle', clip: 'sleep', period: 'night' },
  2: { title: 'Deep night sleep', activityNote: 'Recharging for morning store duties', clip: 'sleep', period: 'night' },
  3: { title: 'Peaceful snooze', activityNote: 'Dreaming of neatly stocked aisles', clip: 'sleep', period: 'night' },
  4: { title: 'Early morning rest', activityNote: 'Resting lightly before sunrise', clip: 'sleep', period: 'night' },
  5: { title: 'Pre-dawn snooze', activityNote: 'Almost time for the morning shift', clip: 'sleep', period: 'night' },
  6: { title: 'Morning warm-up stretch', activityNote: 'Waking up and getting ready', clip: 'wake-stretch', period: 'morning' },
  7: { title: 'Dusting mini store desk', activityNote: 'Wiping the miniature desk with cleaning cloth', clip: 'clean-desk', period: 'morning' },
  8: { title: 'Checking laptop inventory', activityNote: 'Typing stock notes on miniature laptop', clip: 'desk-laptop', period: 'morning' },
  9: { title: 'Clipboard shelf check', activityNote: 'Checking grocery stock list on clipboard', clip: 'organize-shelves', period: 'morning' },
  10: { title: 'Reviewing product photos', activityNote: 'Using mouse to inspect product thumbnails', clip: 'desk-images', period: 'morning' },
  11: { title: 'Auditing store list', activityNote: 'Double-checking product details at mini desk', clip: 'desk-audit', period: 'morning' },
  12: { title: 'Checking noon orders', activityNote: 'Reviewing virtual orders on laptop', clip: 'desk-orders', period: 'midday' },
  13: { title: 'Quick biscuit lunch', activityNote: 'Nibbling a tiny snack with satisfied smile', clip: 'eat-snack', period: 'midday' },
  14: { title: 'Typing on mini laptop', activityNote: 'Working at miniature desk with focused eyes', clip: 'desk-laptop', period: 'afternoon' },
  15: { title: 'Organising aisles', activityNote: 'Holding mini clipboard to tidy categories', clip: 'organize-shelves', period: 'afternoon' },
  16: { title: 'Packing miniature parcel', activityNote: 'Carefully placing items into a tiny parcel', clip: 'pack-order', period: 'afternoon' },
  17: { title: 'Evening chai break', activityNote: 'Sipping warm steaming Bikaner House tea', clip: 'drink-tea', period: 'afternoon' },
  18: { title: 'Product image review', activityNote: 'Moving miniature mouse over product thumbnails', clip: 'desk-images', period: 'evening' },
  19: { title: 'Tidying mini workspace', activityNote: 'Cleaning miniature desk with a small cloth', clip: 'clean-desk', period: 'evening' },
  20: { title: 'Evening clipboard check', activityNote: 'Checking evening grocery list', clip: 'organize-shelves', period: 'evening' },
  21: { title: 'Final laptop review', activityNote: 'Wrapping up virtual daily notes on laptop', clip: 'desk-audit', period: 'evening' },
  22: { title: 'Sleepy evening wind-down', activityNote: 'Resting quietly before closing time', clip: 'sleep', period: 'night' },
  23: { title: 'Sleeping peacefully', activityNote: 'Closed eyes, calm breathing & tiny Zs', clip: 'sleep', period: 'night' },
};

export function getSmallRoamingMascotTask(hour: number): HourlyMascotTask {
  const normalized = ((Math.floor(hour) % 24) + 24) % 24;
  const base = DAILY_MASCOT_SCHEDULE[normalized] ?? DAILY_MASCOT_SCHEDULE[9];
  const override = SMALL_MASCOT_TASK_BY_HOUR[normalized];
  if (!override) return base;
  return {
    hour: normalized,
    hourLabel: base.hourLabel,
    ...override,
  };
}

export interface ActivityTransitionState {
  activeTask: HourlyMascotTask;
  pendingTask: HourlyMascotTask | null;
  cycleElapsedSec: number;
  minCycleDurationSec: number;
}

/**
 * Smooth hourly transition state machine:
 * - Never abruptly cuts off an in-progress animation cycle when the clock ticks to a new hour.
 * - Queues the incoming hourly task and transitions cleanly at the end of the current cycle beat.
 */
export function stepHourlyTransition(
  state: ActivityTransitionState,
  targetHour: number,
  dtSec: number
): ActivityTransitionState {
  const desiredTask = getHourlyMascotTask(targetHour);
  const nextElapsed = state.cycleElapsedSec + Math.max(0, dtSec);

  if (desiredTask.hour === state.activeTask.hour) {
    return {
      ...state,
      pendingTask: null,
      cycleElapsedSec: nextElapsed % state.minCycleDurationSec,
    };
  }

  // Wait for the current animation cycle to complete cleanly before switching
  if (nextElapsed >= state.minCycleDurationSec) {
    return {
      activeTask: desiredTask,
      pendingTask: null,
      cycleElapsedSec: 0,
      minCycleDurationSec: state.minCycleDurationSec,
    };
  }

  return {
    ...state,
    pendingTask: desiredTask,
    cycleElapsedSec: nextElapsed,
  };
}
