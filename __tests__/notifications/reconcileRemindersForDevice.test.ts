jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
}));

jest.mock('@/notifications/applyReminderCommandOutboxItem', () => ({
  applyReminderCommandOutboxItem: jest.fn(async () => undefined),
}));

jest.mock('@/notifications/localReminderTriggers', () => ({
  ...jest.requireActual('@/notifications/localReminderTriggers'),
  readLocalReminderTriggers: jest.fn(),
  cancelManagedReminderTrigger: jest.fn(async () => undefined),
}));

jest.mock('@/notifications/processReminderCommandOutbox', () => ({
  waitForReminderNativeWindow: jest.fn(async () => undefined),
}));

jest.mock('@/recurring/recurringTasksApi', () => ({
  getRecurringTasks: jest.fn(),
  updateRecurringTask: jest.fn(),
}));

jest.mock('@/user/userPreferences', () => ({
  patchUserPreferences: jest.fn(),
  applyPreferencesToCurrentUser: (user: object, preferences: { device: unknown }) => ({
    ...user,
    device: preferences.device,
  }),
}));

jest.mock('@/user/currentUserQuery', () => ({
  currentUserQueryKey: (token: string) => ['current-user', token],
  loadCurrentUserWithTimezoneSync: jest.fn(),
}));

import { QueryClient } from '@tanstack/react-query';
import { applyReminderCommandOutboxItem } from '@/notifications/applyReminderCommandOutboxItem';
import {
  cancelManagedReminderTrigger,
  readLocalReminderTriggers,
} from '@/notifications/localReminderTriggers';
import { reconcileRemindersForDevice } from '@/notifications/reconcileRemindersForDevice';
import { reminderNotificationIdForTask } from '@/notifications/recurringReminderPlan';
import {
  getRecurringTasks,
  updateRecurringTask,
} from '@/recurring/recurringTasksApi';
import { patchUserPreferences } from '@/user/userPreferences';

const apply = applyReminderCommandOutboxItem as jest.Mock;
const readLocal = readLocalReminderTriggers as jest.Mock;
const cancelTrigger = cancelManagedReminderTrigger as jest.Mock;
const fetchTasks = getRecurringTasks as jest.Mock;
const updateTask = updateRecurringTask as jest.Mock;
const patchPrefs = patchUserPreferences as jest.Mock;

const TASK_ID = '11111111-2222-4333-8444-555555555555';
const TASK_TRIGGER_ID = reminderNotificationIdForTask(TASK_ID);
/** 2026-12-11 20:00 Europe/Berlin (UTC+1). */
const EVENING_TS = Date.UTC(2026, 11, 11, 19, 0);
/** 2026-12-11 09:00 Europe/Berlin. */
const MORNING_TS = Date.UTC(2026, 11, 11, 8, 0);

function makeUser(device: object | null) {
  return { id: 'u', timezone: 'Europe/Berlin', device };
}

function makeTask(overrides: Record<string, unknown> = {}) {
  return {
    id: TASK_ID,
    title: 'Task',
    notificationEnabled: false,
    notificationTime: null,
    ...overrides,
  };
}

describe('reconcileRemindersForDevice', () => {
  const never = () => false;
  let queryClient: QueryClient;

  function ctx(hasPremiumAccess = true) {
    return {
      queryClient,
      accessToken: 'token',
      t: (key: string) => key,
      hasPremiumAccess,
    };
  }

  function seedUser(device: object | null) {
    queryClient.setQueryData(['current-user', 'token'], makeUser(device));
  }

  beforeEach(() => {
    jest.clearAllMocks();
    queryClient = new QueryClient();
  });

  it('restored: re-creates alarms the server has enabled, cancels nothing', async () => {
    seedUser({
      dailyReviewNotificationEnabled: true,
      dailyReviewNotificationTime: '20:00',
    });
    fetchTasks.mockResolvedValue([
      makeTask({ notificationEnabled: true, notificationTime: '09:00' }),
    ]);
    readLocal.mockResolvedValue([]);

    await expect(
      reconcileRemindersForDevice(ctx(), 'restored', never),
    ).resolves.toBe(true);

    const applied = apply.mock.calls.map(call => call[0].notificationId);
    expect(applied).toEqual(['daily-review-reminder', TASK_TRIGGER_ID]);
    expect(cancelTrigger).not.toHaveBeenCalled();
    expect(patchPrefs).not.toHaveBeenCalled();
  });

  it('new_id: adopts old local alarms onto the new device, keeps them ringing', async () => {
    seedUser(null);
    fetchTasks.mockResolvedValue([makeTask()]);
    readLocal.mockResolvedValue([
      { id: 'daily-review-reminder', timestamp: EVENING_TS },
      { id: TASK_TRIGGER_ID, timestamp: MORNING_TS },
    ]);
    patchPrefs.mockResolvedValue({
      device: {
        dailyReviewNotificationEnabled: true,
        dailyReviewNotificationTime: '20:00',
      },
    });
    updateTask.mockResolvedValue(
      makeTask({ notificationEnabled: true, notificationTime: '09:00' }),
    );

    await expect(
      reconcileRemindersForDevice(ctx(), 'new_id', never),
    ).resolves.toBe(true);

    expect(patchPrefs).toHaveBeenCalledWith(queryClient, 'token', {
      dailyReviewNotificationEnabled: true,
      dailyReviewNotificationTime: '20:00',
    });
    expect(updateTask).toHaveBeenCalledWith(TASK_ID, {
      notificationEnabled: true,
      notificationTime: '09:00',
    });
    // Alarms already exist locally → no native rewrite, nothing pruned.
    expect(apply).not.toHaveBeenCalled();
    expect(cancelTrigger).not.toHaveBeenCalled();
  });

  it('new_id: cancels old alarms the new device configured differently', async () => {
    seedUser({
      dailyReviewNotificationEnabled: false,
      dailyReviewNotificationTime: '20:00',
    });
    fetchTasks.mockResolvedValue([
      makeTask({ notificationEnabled: false, notificationTime: '08:00' }),
    ]);
    readLocal.mockResolvedValue([
      { id: 'daily-review-reminder', timestamp: EVENING_TS },
      { id: TASK_TRIGGER_ID, timestamp: MORNING_TS },
    ]);

    await expect(
      reconcileRemindersForDevice(ctx(), 'new_id', never),
    ).resolves.toBe(true);

    // Settings made under the new id win — never overwritten.
    expect(patchPrefs).not.toHaveBeenCalled();
    expect(updateTask).not.toHaveBeenCalled();
    expect(cancelTrigger.mock.calls.map(call => call[0]).sort()).toEqual(
      ['daily-review-reminder', TASK_TRIGGER_ID].sort(),
    );
  });

  it('new_id: cancels orphaned alarms of tasks that no longer exist', async () => {
    seedUser({
      dailyReviewNotificationEnabled: true,
      dailyReviewNotificationTime: '20:00',
    });
    fetchTasks.mockResolvedValue([]);
    readLocal.mockResolvedValue([
      { id: 'daily-review-reminder', timestamp: EVENING_TS },
      { id: 'recurring-reminder-task-deadbeef', timestamp: MORNING_TS },
    ]);

    await reconcileRemindersForDevice(ctx(), 'new_id', never);

    expect(cancelTrigger).toHaveBeenCalledTimes(1);
    expect(cancelTrigger).toHaveBeenCalledWith('recurring-reminder-task-deadbeef');
  });

  it('without premium only drops leftovers and never calls the server', async () => {
    readLocal.mockResolvedValue([
      { id: 'daily-review-reminder', timestamp: EVENING_TS },
      { id: TASK_TRIGGER_ID, timestamp: MORNING_TS },
    ]);

    await expect(
      reconcileRemindersForDevice(ctx(false), 'new_id', never),
    ).resolves.toBe(true);

    expect(fetchTasks).not.toHaveBeenCalled();
    expect(cancelTrigger).toHaveBeenCalledTimes(2);
  });

  it('does nothing destructive when the local alarm state is unreadable', async () => {
    seedUser(null);
    fetchTasks.mockResolvedValue([makeTask()]);
    readLocal.mockResolvedValue(null);

    await expect(
      reconcileRemindersForDevice(ctx(), 'new_id', never),
    ).resolves.toBe(true);

    expect(cancelTrigger).not.toHaveBeenCalled();
    expect(patchPrefs).not.toHaveBeenCalled();
  });

  it('stops and reports not-completed when cancelled', async () => {
    seedUser(null);
    fetchTasks.mockResolvedValue([makeTask()]);
    readLocal.mockResolvedValue([]);

    await expect(
      reconcileRemindersForDevice(ctx(), 'new_id', () => true),
    ).resolves.toBe(false);

    expect(apply).not.toHaveBeenCalled();
    expect(cancelTrigger).not.toHaveBeenCalled();
  });
});
