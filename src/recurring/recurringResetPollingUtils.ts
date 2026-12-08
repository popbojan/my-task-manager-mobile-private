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

export type LocalWallClock = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
};

function wallClockMatches(
  candidateMs: number,
  timeZone: string,
  local: LocalWallClock,
): boolean {
  const parts = readLocalTimeParts(new Date(candidateMs), timeZone);
  return (
    parts.year === local.year &&
    parts.month === local.month &&
    parts.day === local.day &&
    parts.hour === local.hour &&
    parts.minute === local.minute
  );
}

/** Zone offset (ms) at an instant: wall-clock-as-UTC minus the instant (minute precision). */
function zoneOffsetMsAt(instantMs: number, timeZone: string): number {
  const parts = readLocalTimeParts(new Date(instantMs), timeZone);
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    0,
  );
  return asUtc - Math.floor(instantMs / MS_PER_MINUTE) * MS_PER_MINUTE;
}

/**
 * UTC instant for a local wall-clock time, or null when that time does not
 * exist (DST gap). 2–4 Intl calls — never scan minute by minute on the JS thread.
 */
export function tryLocalWallClockUtcMs(
  timeZone: string,
  local: LocalWallClock,
): number | null {
  const resolved = resolveRecurringResetTimezone(timeZone);
  const guess = Date.UTC(
    local.year,
    local.month - 1,
    local.day,
    local.hour,
    local.minute,
    0,
  );

  const firstOffset = zoneOffsetMsAt(guess, resolved);
  let candidate = guess - firstOffset;
  const secondOffset = zoneOffsetMsAt(candidate, resolved);
  if (secondOffset !== firstOffset) {
    candidate = guess - secondOffset;
  }

  if (wallClockMatches(candidate, resolved, local)) {
    // Ambiguous (DST fall-back) times: use the earliest instant.
    const earlier = candidate - 60 * MS_PER_MINUTE;
    return wallClockMatches(earlier, resolved, local) ? earlier : candidate;
  }

  // Rare: offset changed between guess and candidate. One bounded scan.
  for (let offsetMin = -14 * 60; offsetMin <= 36 * 60; offsetMin++) {
    const scanned = guess + offsetMin * MS_PER_MINUTE;
    if (wallClockMatches(scanned, resolved, local)) {
      return scanned;
    }
  }

  return null;
}

/** Like `tryLocalWallClockUtcMs`, falling back to the UTC-treated guess in a DST gap. */
export function localWallClockUtcMs(
  timeZone: string,
  local: LocalWallClock,
): number {
  return (
    tryLocalWallClockUtcMs(timeZone, local) ??
    Date.UTC(local.year, local.month - 1, local.day, local.hour, local.minute, 0)
  );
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
  const fromParts = readLocalTimeParts(from, timeZone);

  // Already inside the target minute.
  if (fromParts.hour === hour && fromParts.minute === minute) {
    return 0;
  }

  // Direct wall-clock lookup (a few Intl calls) instead of scanning up to
  // 2880 minutes — this runs every minute while Heute is open.
  for (let dayOffset = 0; dayOffset <= 2; dayOffset++) {
    const day = new Date(
      Date.UTC(fromParts.year, fromParts.month - 1, fromParts.day + dayOffset),
    );
    const instant = tryLocalWallClockUtcMs(timeZone, {
      year: day.getUTCFullYear(),
      month: day.getUTCMonth() + 1,
      day: day.getUTCDate(),
      hour,
      minute,
    });

    if (instant !== null && instant >= fromMs) {
      return instant - fromMs;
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
  return localWallClockUtcMs(timeZone, {
    year: localDay.year,
    month: localDay.month,
    day: localDay.day,
    hour: 0,
    minute: 0,
  });
}

/**
 * Local calendar day whose 00:00 reset the poll is waiting for. During the
 * pre-midnight part of the window (23:57–23:59) that is TOMORROW — otherwise
 * last night's reset would look like "already recorded" and end polling early.
 */
export function resetTargetLocalDay(
  parts: LocalTimeParts,
): Pick<LocalTimeParts, 'year' | 'month' | 'day'> {
  if (parts.hour === 23 && isInResetPollWindow(parts)) {
    const next = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + 1));
    return {
      year: next.getUTCFullYear(),
      month: next.getUTCMonth() + 1,
      day: next.getUTCDate(),
    };
  }

  return { year: parts.year, month: parts.month, day: parts.day };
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
  const todaysResetMs = localDailyResetInstantMs(
    timeZone,
    resetTargetLocalDay(localNow),
  );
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

/** Extra GETs shortly after the exact reset instant (server runs the pending reset on GET). */
export const RESET_BOUNDARY_POLL_OFFSETS_MS = [1_500, 6_000] as const;

/** Grace after `nextResetAt` before we treat cached tasks as stale. */
export const RESET_STALE_GRACE_MS = 3_000;

/**
 * Cached tasks are stale once the earliest cached `nextResetAt` has passed:
 * the backend has (or will on the next GET) reset them, so the UI still shows
 * yesterday's statuses. Independent of the poll window / app state.
 */
export function isResetCacheStale(
  tasks: RecurringTask[] | undefined,
  nowMs: number,
  graceMs: number = RESET_STALE_GRACE_MS,
): boolean {
  if (!tasks?.length) {
    return false;
  }

  const nextMin = minNextResetAtMs(tasks);
  return nextMin !== null && nowMs >= nextMin + graceMs;
}

/**
 * Delays (from `from`) for GETs right at the reset boundary, so users do not
 * wait for the next 30s tick. Uses the cached `nextResetAt` when it is close,
 * otherwise the next local 00:00.
 */
export function buildResetBoundaryPollDelaysMs(
  timeZone: string,
  from: Date,
  cachedTasks: RecurringTask[] | undefined,
): number[] {
  const fromMs = from.getTime();
  const cachedNext = cachedTasks?.length ? minNextResetAtMs(cachedTasks) : null;
  const tenMinutes = 10 * MS_PER_MINUTE;

  const boundaryMs =
    cachedNext !== null &&
    cachedNext >= fromMs - tenMinutes &&
    cachedNext <= fromMs + tenMinutes
      ? cachedNext
      : fromMs + msUntilLocalClock(timeZone, 0, 0, from);

  return RESET_BOUNDARY_POLL_OFFSETS_MS.map(offset => boundaryMs + offset - fromMs)
    .filter(delay => delay > 0 && delay <= tenMinutes);
}
