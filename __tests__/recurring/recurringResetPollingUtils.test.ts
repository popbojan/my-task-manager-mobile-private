import type { RecurringTask } from '@/api/generated';
import { RecurringTaskStatus } from '@/api/generated';
import {
  buildActivePollDelaysMs,
  buildResetBoundaryPollDelaysMs,
  buildResetPollSchedule,
  fullWindowPollDelaysMs,
  hasNextResetAdvanced,
  hasTodaysResetRecorded,
  isInResetPollWindow,
  isResetCacheStale,
  minNextResetAtMs,
  msUntilLocalClock,
  readLocalTimeParts,
  resetTargetLocalDay,
  RESET_POLL_INTERVAL_MS,
  shouldCatchUpResetPoll,
} from '@/recurring/recurringResetPollingUtils';

function task(nextResetAt: Date, lastResetAt: Date | null = null): RecurringTask {
  return {
    id: 'task-1',
    title: 'Test',
    description: null,
    status: RecurringTaskStatus.Done,
    streakCount: 1,
    lastCompletedAt: null,
    lastResetAt,
    nextResetAt,
    notificationEnabled: false,
    notificationTime: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  };
}

describe('recurringResetPollingUtils', () => {
  it('uses a 30s interval across the ~9 minute midnight window', () => {
    expect(RESET_POLL_INTERVAL_MS).toBe(30_000);
    expect(fullWindowPollDelaysMs()).toHaveLength(18);
    expect(fullWindowPollDelaysMs()[0]).toBe(0);
    expect(fullWindowPollDelaysMs()[1]).toBe(30_000);
  });

  it('treats late evening and early morning as inside the poll window', () => {
    expect(isInResetPollWindow({ year: 2026, month: 6, day: 8, hour: 23, minute: 57 })).toBe(
      true,
    );
    expect(isInResetPollWindow({ year: 2026, month: 6, day: 9, hour: 0, minute: 5 })).toBe(
      true,
    );
    expect(isInResetPollWindow({ year: 2026, month: 6, day: 9, hour: 0, minute: 6 })).toBe(
      false,
    );
    expect(isInResetPollWindow({ year: 2026, month: 6, day: 8, hour: 23, minute: 56 })).toBe(
      false,
    );
  });

  it('detects when nextResetAt moved forward after the backend reset', () => {
    const baseline = new Date('2026-06-07T22:00:00.000Z');
    const advanced = new Date('2026-06-08T22:00:00.000Z');

    expect(hasNextResetAdvanced(baseline.getTime(), [task(baseline)])).toBe(false);
    expect(hasNextResetAdvanced(baseline.getTime(), [task(advanced)])).toBe(true);
  });

  it('uses the earliest nextResetAt across tasks', () => {
    const earlier = new Date('2026-06-07T22:00:00.000Z');
    const later = new Date('2026-06-08T22:00:00.000Z');

    expect(minNextResetAtMs([task(later), task(earlier)])).toBe(earlier.getTime());
  });

  it('detects when todays reset is already recorded during the poll window', () => {
    const now = new Date('2026-10-22T22:02:00.000Z');
    const tasks = [
      task(
        new Date('2026-10-23T22:00:00.000Z'),
        new Date('2026-10-22T22:00:00.000Z'),
      ),
    ];

    expect(hasTodaysResetRecorded(tasks, 'Europe/Berlin', now)).toBe(true);
  });

  it('builds 30s poll delays for the remaining window after midnight', () => {
    const from = new Date('2026-06-08T22:02:10.000Z');
    const plan = buildResetPollSchedule('Europe/Berlin', from);
    const delays = buildActivePollDelaysMs('Europe/Berlin', from);

    expect(plan.mode).toBe('active');
    if (plan.mode !== 'active') {
      return;
    }

    expect(plan.delaysMs).toEqual(delays);
    expect(plan.delaysMs[0]).toBe(0);
    expect(plan.delaysMs[1]).toBe(30_000);
    expect(plan.delaysMs.length).toBeGreaterThan(4);
  });

  it('builds 30s poll delays when inside the pre-midnight window', () => {
    const from = new Date('2026-06-08T21:58:10.000Z');
    const plan = buildResetPollSchedule('Europe/Berlin', from);

    expect(plan.mode).toBe('active');
    if (plan.mode !== 'active') {
      return;
    }

    expect(plan.delaysMs[0]).toBe(0);
    expect(plan.delaysMs[1]).toBe(30_000);
    expect(plan.delaysMs.length).toBeGreaterThan(10);
  });

  it('chunks wait until 23:57 to at most one minute', () => {
    const from = new Date('2026-06-08T12:00:00.000Z');
    const plan = buildResetPollSchedule('Europe/Berlin', from);

    expect(plan.mode).toBe('wait');
    if (plan.mode !== 'wait') {
      return;
    }

    expect(plan.waitMs).toBe(60_000);
  });

  it('does not treat last night\'s reset as recorded before midnight (23:57–23:59)', () => {
    // 23:58 Berlin on 2026-06-08; the reset of 06-08 00:00 already ran this morning.
    const beforeMidnight = new Date('2026-06-08T21:58:00.000Z');
    const tasks = [
      task(
        new Date('2026-06-08T22:00:00.000Z'),
        new Date('2026-06-07T22:00:05.000Z'),
      ),
    ];

    expect(hasTodaysResetRecorded(tasks, 'Europe/Berlin', beforeMidnight)).toBe(false);

    // After the 00:00 reset ran, it is recorded for the new day.
    const afterReset = [
      task(
        new Date('2026-06-09T22:00:00.000Z'),
        new Date('2026-06-08T22:00:05.000Z'),
      ),
    ];
    expect(
      hasTodaysResetRecorded(
        afterReset,
        'Europe/Berlin',
        new Date('2026-06-08T22:00:30.000Z'),
      ),
    ).toBe(true);
  });

  it('resetTargetLocalDay rolls to tomorrow only in the pre-midnight window', () => {
    expect(
      resetTargetLocalDay({ year: 2026, month: 12, day: 31, hour: 23, minute: 58 }),
    ).toEqual({ year: 2027, month: 1, day: 1 });
    expect(
      resetTargetLocalDay({ year: 2026, month: 6, day: 8, hour: 23, minute: 30 }),
    ).toEqual({ year: 2026, month: 6, day: 8 });
    expect(
      resetTargetLocalDay({ year: 2026, month: 6, day: 9, hour: 0, minute: 2 }),
    ).toEqual({ year: 2026, month: 6, day: 9 });
  });

  it('flags cached tasks as stale once nextResetAt has passed', () => {
    const next = new Date('2026-06-08T22:00:00.000Z');
    const tasks = [task(next)];

    expect(isResetCacheStale(tasks, next.getTime() + 1_000)).toBe(false);
    expect(isResetCacheStale(tasks, next.getTime() + 3_000)).toBe(true);
    expect(isResetCacheStale([], next.getTime() + 60_000)).toBe(false);
    expect(isResetCacheStale(undefined, next.getTime() + 60_000)).toBe(false);
  });

  it('schedules boundary polls 1.5s and 6s after the cached nextResetAt', () => {
    const next = new Date('2026-06-08T22:00:00.000Z');
    const from = new Date('2026-06-08T21:57:00.000Z');

    expect(
      buildResetBoundaryPollDelaysMs('Europe/Berlin', from, [task(next)]),
    ).toEqual([3 * 60_000 + 1_500, 3 * 60_000 + 6_000]);

    // Without cache: falls back to the next local 00:00.
    expect(buildResetBoundaryPollDelaysMs('Europe/Berlin', from, undefined)).toEqual([
      3 * 60_000 + 1_500,
      3 * 60_000 + 6_000,
    ]);
  });

  it('msUntilLocalClock matches the old minute scan and is exact', () => {
    const legacy = (tz: string, hour: number, minute: number, from: Date) => {
      const fromMs = from.getTime();
      for (let i = 0; i <= 48 * 60; i++) {
        const candidate = new Date(fromMs + i * 60_000);
        const parts = readLocalTimeParts(candidate, tz);
        if (parts.hour === hour && parts.minute === minute) {
          return candidate.getTime() - fromMs;
        }
      }
      return 24 * 60 * 60_000;
    };

    for (const tz of ['Europe/Berlin', 'America/New_York', 'Asia/Kolkata', 'UTC']) {
      for (const iso of [
        '2026-06-08T12:00:00.000Z',
        '2026-03-28T23:30:00.000Z',
        '2026-03-29T00:30:00.000Z', // EU DST start night
        '2026-10-24T23:30:00.000Z',
        '2026-10-25T00:30:00.000Z', // EU DST end night
        '2026-11-01T03:30:00.000Z',
      ]) {
        const from = new Date(iso);
        for (const [h, m] of [
          [0, 0],
          [0, 6],
          [23, 57],
        ]) {
          expect(msUntilLocalClock(tz, h, m, from)).toBe(legacy(tz, h, m, from));
        }
      }
    }

    // Seconds are respected (old scan rounded up to a whole minute).
    expect(
      msUntilLocalClock(
        'Europe/Berlin',
        23,
        57,
        new Date('2026-06-08T21:56:30.000Z'),
      ),
    ).toBe(30_000);
    // Inside the target minute → 0.
    expect(
      msUntilLocalClock(
        'Europe/Berlin',
        23,
        57,
        new Date('2026-06-08T21:57:20.000Z'),
      ),
    ).toBe(0);
  });

  it('catch-up after a missed window when todays reset is not recorded', () => {
    const now = new Date('2026-06-08T22:15:00.000Z');
    const parts = readLocalTimeParts(now, 'Europe/Berlin');
    const staleTasks = [
      task(
        new Date('2026-06-08T22:00:00.000Z'),
        new Date('2026-06-07T22:00:00.000Z'),
      ),
    ];

    expect(shouldCatchUpResetPoll(parts, staleTasks, 'Europe/Berlin', now)).toBe(
      true,
    );
  });
});
