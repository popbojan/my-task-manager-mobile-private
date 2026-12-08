import type { RecurringTask } from '@/api/generated';
import { isPremiumPreviewTask } from '@/utils/recurringPremiumPreview';

/** Poll every 30s inside the midnight window (user timezone). */
export const RESET_POLL_INTERVAL_MS = 30_000;

/** Window start (inclusive): 23:57 local. */
export const RESET_POLL_WINDOW_START = { hour: 23, minute: 57 } as const;

/** First minute after the poll window — avoid re-arming until this time. */
export const RESET_POLL_COOLDOWN_HOUR = 0;
export const RESET_POLL_COOLDOWN_MINUTE = 6;

/** Re-check schedule at least this often so overnight waits are not one long timer. */
export const RESET_POLL_WAIT_CHUNK_MS = 60_000;

const MS_PER_MINUTE = 60_000;

export type LocalTimeParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
};

const timeZoneValidityCache = new Map<string, boolean>();
const localPartsFormatterCache = new Map<string, Intl.DateTimeFormat>();

/**
 * Cached — Intl.DateTimeFormat construction is very expensive on Hermes/Android
 * and used to run thousands of times per reminder (froze the JS thread).
 */
function isValidIanaTimeZone(timeZone: string): boolean {
  const cached = timeZoneValidityCache.get(timeZone);
  if (cached !== undefined) {
    return cached;
  }

  let valid = false;
  try {
    Intl.DateTimeFormat(undefined, { timeZone });
    valid = true;
  } catch {
    valid = false;
  }

  timeZoneValidityCache.set(timeZone, valid);
  return valid;
}

function getLocalPartsFormatter(safeTimeZone: string): Intl.DateTimeFormat {
  let formatter = localPartsFormatterCache.get(safeTimeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: safeTimeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    localPartsFormatterCache.set(safeTimeZone, formatter);
  }
  return formatter;
}

export function resolveRecurringResetTimezone(
  userTimezone: string | null | undefined,
): string {
  const trimmed = userTimezone?.trim();
  if (trimmed && isValidIanaTimeZone(trimmed)) {
    return trimmed;
  }

  try {
    const deviceTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (deviceTimezone && isValidIanaTimeZone(deviceTimezone)) {
      return deviceTimezone;
    }
  } catch {
    // Fall through to UTC.
  }

  return 'UTC';
}

export function readLocalTimeParts(date: Date, timeZone: string): LocalTimeParts {
  const safeTimeZone = isValidIanaTimeZone(timeZone) ? timeZone : 'UTC';
  const parts = getLocalPartsFormatter(safeTimeZone).formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find(part => part.type === type)?.value ?? '0');

  // en-US hour12:false can yield "24" for midnight — normalize to 0.
  const hour = read('hour') % 24;

  return {
    year: read('year'),
    month: read('month'),
    day: read('day'),
    hour,
    minute: read('minute'),
  };
}

/** Order within the wrap-around window: 23:57=-3 … 00:00=0 … 00:05=5. */
export function resetPollWindowOrder(hour: number, minute: number): number | null {
  if (hour === 23 && minute >= 57) {
    return minute - 60;
  }
  if (hour === 0 && minute <= 5) {
    return minute;
  }
  return null;
}

export function isInResetPollWindow(parts: LocalTimeParts): boolean {
  return resetPollWindowOrder(parts.hour, parts.minute) != null;
}

/** Milliseconds from `from` until the next local clock time (hour:minute) in `timeZone`. */
export function msUntilLocalClock(
  timeZone: string,
  hour: number,
  minute: number,
  from = new Date(),
): number {
  const fromMs = from.getTime();

  for (let minuteOffset = 0; minuteOffset <= 48 * 60; minuteOffset++) {
    const candidate = new Date(fromMs + minuteOffset * MS_PER_MINUTE);
    const parts = readLocalTimeParts(candidate, timeZone);

    if (parts.hour === hour && parts.minute === minute && candidate.getTime() >= fromMs) {
      return candidate.getTime() - fromMs;
    }
  }

  return 24 * 60 * MS_PER_MINUTE;
}

/** Delays from `from` every 30s until local cooldown (00:06). */
export function buildActivePollDelaysMs(
  timeZone: string,
  from = new Date(),
): number[] {
  const endDelayMs = msUntilLocalClock(
    timeZone,
    RESET_POLL_COOLDOWN_HOUR,
    RESET_POLL_COOLDOWN_MINUTE,
    from,
  );

  if (endDelayMs <= 0) {
    return [];
  }

  const delaysMs: number[] = [];
  for (let delay = 0; delay < endDelayMs; delay += RESET_POLL_INTERVAL_MS) {
    delaysMs.push(delay);
  }
  return delaysMs;
}

/** Full-window length helper (23:57:00 → 00:06:00 ≈ 9 minutes). */
export function fullWindowPollDelaysMs(): number[] {
  const windowMs =
    (RESET_POLL_COOLDOWN_MINUTE + (60 - RESET_POLL_WINDOW_START.minute)) *
    MS_PER_MINUTE;
  const count = Math.floor(windowMs / RESET_POLL_INTERVAL_MS);
  return Array.from({ length: count }, (_, index) => index * RESET_POLL_INTERVAL_MS);
}

export type ResetPollSchedulePlan =
  | {
      mode: 'active';
      delaysMs: number[];
    }
  | {
      mode: 'wait';
      waitMs: number;
    };

/**
 * Poll every 30s from 23:57 through 00:05 (user timezone).
 * GETs trigger the pending on-demand reset when due.
 */
export function msUntilNextResetPollCycle(
  timeZone: string,
  from = new Date(),
): number {
  const parts = readLocalTimeParts(from, timeZone);

  if (isInResetPollWindow(parts)) {
    return msUntilLocalClock(
      timeZone,
      RESET_POLL_COOLDOWN_HOUR,
      RESET_POLL_COOLDOWN_MINUTE,
      from,
    );
  }

  return msUntilLocalClock(
    timeZone,
    RESET_POLL_WINDOW_START.hour,
    RESET_POLL_WINDOW_START.minute,
    from,
  );
}

export function buildResetPollSchedule(
  timeZone: string,
  from = new Date(),
): ResetPollSchedulePlan {
  const parts = readLocalTimeParts(from, timeZone);

  if (isInResetPollWindow(parts)) {
    return {
      mode: 'active',
      delaysMs: buildActivePollDelaysMs(timeZone, from),
    };
  }

  return {
    mode: 'wait',
    waitMs: Math.min(
      msUntilLocalClock(
        timeZone,
        RESET_POLL_WINDOW_START.hour,
        RESET_POLL_WINDOW_START.minute,
        from,
      ),
      RESET_POLL_WAIT_CHUNK_MS,
    ),
  };
}

/**
 * After resume: catch up if we are in the window, or if today's reset is still
 * missing after the window (screen-off / killed timers).
 */
export function shouldCatchUpResetPoll(
  parts: LocalTimeParts,
  tasks: RecurringTask[] | undefined,
  timeZone: string,
  now = new Date(),
): boolean {
  if (isInResetPollWindow(parts)) {
    return true;
  }

  const minutesOfDay = parts.hour * 60 + parts.minute;
  const windowEnded = minutesOfDay >= RESET_POLL_COOLDOWN_MINUTE;
  if (!windowEnded) {
    return false;
  }

  if (!tasks?.length) {
    return true;
  }

  return !hasTodaysResetRecorded(tasks, timeZone, now);
}

/** UTC instant of 00:00 on the given local calendar day in `timeZone`. */
export function localDailyResetInstantMs(
  timeZone: string,
  localDay: Pick<LocalTimeParts, 'year' | 'month' | 'day'>,
): number {
  const guess = Date.UTC(localDay.year, localDay.month - 1, localDay.day, 0, 0, 0);

  for (let offsetMin = -12 * 60; offsetMin <= 36 * 60; offsetMin++) {
    const candidate = new Date(guess + offsetMin * MS_PER_MINUTE);
    const parts = readLocalTimeParts(candidate, timeZone);

    if (
      parts.year === localDay.year &&
      parts.month === localDay.month &&
      parts.day === localDay.day &&
      parts.hour === 0 &&
      parts.minute === 0
    ) {
      return candidate.getTime();
    }
  }

  return guess;
}

export function maxLastResetAtMs(tasks: RecurringTask[]): number | null {
  let max: number | null = null;

  for (const task of tasks) {
    if (isPremiumPreviewTask(task.id) || !task.lastResetAt) {
      continue;
    }

    const ms = task.lastResetAt.getTime();
    if (max === null || ms > max) {
      max = ms;
    }
  }

  return max;
}

/**
 * True when the backend already recorded today's 00:00 reset
 * (cron or on-demand GET).
 */
export function hasTodaysResetRecorded(
  tasks: RecurringTask[],
  timeZone: string,
  now = new Date(),
): boolean {
  const localNow = readLocalTimeParts(now, timeZone);
  const todaysResetMs = localDailyResetInstantMs(timeZone, localNow);
  const lastResetMs = maxLastResetAtMs(tasks);

  if (lastResetMs === null) {
    return false;
  }

  return lastResetMs >= todaysResetMs - MS_PER_MINUTE;
}

export function minNextResetAtMs(tasks: RecurringTask[]): number | null {
  let min: number | null = null;

  for (const task of tasks) {
    if (isPremiumPreviewTask(task.id)) {
      continue;
    }

    const ms = task.nextResetAt.getTime();
    if (min === null || ms < min) {
      min = ms;
    }
  }

  return min;
}

/** True when the backend advanced at least one task's nextResetAt after `baselineMs`. */
export function hasNextResetAdvanced(
  baselineMs: number | null,
  tasks: RecurringTask[],
): boolean {
  if (baselineMs === null) {
    return false;
  }

  const nextMin = minNextResetAtMs(tasks);
  return nextMin !== null && nextMin > baselineMs;
}
