import { localWallClockUtcMs } from '@/notifications/recurringReminderPlan';
import { readLocalTimeParts } from '@/recurring/recurringResetPollingUtils';

const MS_PER_MINUTE = 60_000;

/** Reference: the original brute-force scan (earliest matching instant). */
function legacyScan(
  timeZone: string,
  local: {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
  },
): number {
  const guess = Date.UTC(
    local.year,
    local.month - 1,
    local.day,
    local.hour,
    local.minute,
    0,
  );

  for (let offsetMin = -14 * 60; offsetMin <= 36 * 60; offsetMin++) {
    const candidate = guess + offsetMin * MS_PER_MINUTE;
    const parts = readLocalTimeParts(new Date(candidate), timeZone);
    const hour = parts.hour === 24 ? 0 : parts.hour;
    if (
      parts.year === local.year &&
      parts.month === local.month &&
      parts.day === local.day &&
      hour === local.hour &&
      parts.minute === local.minute
    ) {
      return candidate;
    }
  }

  return guess;
}

const ZONES = [
  'Europe/Berlin',
  'America/New_York',
  'Asia/Kolkata',
  'Pacific/Auckland',
  'Australia/Lord_Howe',
  'UTC',
];

const DAYS: Array<[number, number, number]> = [
  [2026, 1, 15],
  [2026, 3, 8], // US DST start
  [2026, 3, 29], // EU DST start
  [2026, 4, 5], // NZ DST end
  [2026, 7, 1],
  [2026, 10, 25], // EU DST end
  [2026, 11, 1], // US DST end
];

describe('localWallClockUtcMs', () => {
  it('matches the legacy minute scan across zones and DST days', () => {
    for (const zone of ZONES) {
      for (const [year, month, day] of DAYS) {
        for (const [hour, minute] of [
          [0, 0],
          [2, 30],
          [9, 0],
          [20, 0],
          [23, 59],
        ]) {
          const local = { year, month, day, hour, minute };
          expect({
            zone,
            local,
            ms: localWallClockUtcMs(zone, local),
          }).toEqual({
            zone,
            local,
            ms: legacyScan(zone, local),
          });
        }
      }
    }
  });

  it('is fast enough to run for many tasks on the JS thread', () => {
    const started = Date.now();
    for (let index = 0; index < 200; index += 1) {
      localWallClockUtcMs('Europe/Berlin', {
        year: 2026,
        month: 6,
        day: 1 + (index % 28),
        hour: 9,
        minute: index % 60,
      });
    }
    // Legacy scan needed hundreds of Intl calls per invocation.
    expect(Date.now() - started).toBeLessThan(500);
  });
});
