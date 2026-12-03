import type { RecurringTask } from '@/api/generated';
import { RecurringTaskStatus } from '@/api/generated';
import {
  buildActivePollDelaysMs,
  buildResetPollSchedule,
  fullWindowPollDelaysMs,
  hasNextResetAdvanced,
  hasTodaysResetRecorded,
  isInResetPollWindow,
  minNextResetAtMs,
  readLocalTimeParts,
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
