jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
}));

jest.mock('@/notifications/dailyOpenTasksReminderScheduler', () => ({
  DAILY_REVIEW_REMINDER_ID: 'daily-review-reminder',
  cancelDailyOpenTasksReminderTrigger: jest.fn(async () => undefined),
  syncDailyOpenTasksReminderTrigger: jest.fn(async () => undefined),
}));

jest.mock('@/notifications/recurringReminderScheduler', () => ({
  cancelRecurringReminderByNotificationId: jest.fn(async () => undefined),
  syncOneTaskRecurringReminder: jest.fn(async () => undefined),
}));

jest.mock('@/notifications/dailyOpenTasksReminderPrefs', () => ({
  dailyOpenTasksReminderPrefsFromUser: jest.fn(() => ({
    enabled: true,
    notificationTime: '20:00',
  })),
  saveDailyOpenTasksReminderPrefs: jest.fn(async prefs => prefs),
}));

jest.mock('@/recurring/recurringTasksApi', () => ({
  getRecurringTask: jest.fn(),
}));

jest.mock('@/user/deviceTimezone', () => ({
  getDeviceTimezone: () => 'Europe/Berlin',
}));

import { QueryClient } from '@tanstack/react-query';
import { ReminderCommand } from '@/api/generated';
import { applyReminderCommandOutboxItem } from '@/notifications/applyReminderCommandOutboxItem';
import {
  cancelDailyOpenTasksReminderTrigger,
  syncDailyOpenTasksReminderTrigger,
} from '@/notifications/dailyOpenTasksReminderScheduler';
import {
  cancelRecurringReminderByNotificationId,
  syncOneTaskRecurringReminder,
} from '@/notifications/recurringReminderScheduler';
import { getRecurringTask } from '@/recurring/recurringTasksApi';
import { recurringTasksQueryKey } from '@/recurring/recurringQueryKeys';

const syncDaily = syncDailyOpenTasksReminderTrigger as jest.Mock;
const cancelDaily = cancelDailyOpenTasksReminderTrigger as jest.Mock;
const syncRecurring = syncOneTaskRecurringReminder as jest.Mock;
const cancelRecurring = cancelRecurringReminderByNotificationId as jest.Mock;
const fetchTask = getRecurringTask as jest.Mock;

describe('applyReminderCommandOutboxItem', () => {
  const queryClient = new QueryClient();
  const ctx = {
    queryClient,
    accessToken: 'token',
    t: (key: string) => key,
    hasPremiumAccess: true,
  };

  beforeEach(() => {
    syncDaily.mockClear();
    cancelDaily.mockClear();
    syncRecurring.mockClear();
    cancelRecurring.mockClear();
    fetchTask.mockReset();
    queryClient.clear();
  });

  it('upserts daily_review with failIfNotScheduled when premium enabled', async () => {
    await applyReminderCommandOutboxItem(
      {
        id: '1',
        userId: 'u',
        deviceId: 'd',
        platform: 'ANDROID',
        reminderType: 'daily_review',
        command: ReminderCommand.Upsert,
        taskId: null,
        notificationId: 'daily-review-reminder',
        revision: 1,
      },
      ctx,
    );

    expect(syncDaily).toHaveBeenCalledWith(
      expect.objectContaining({
        enabled: true,
        notificationId: 'daily-review-reminder',
        failIfNotScheduled: true,
      }),
    );
  });

  it('cancels daily_review by notificationId', async () => {
    await applyReminderCommandOutboxItem(
      {
        id: '1',
        userId: 'u',
        deviceId: 'd',
        platform: 'ANDROID',
        reminderType: 'daily_review',
        command: ReminderCommand.Cancel,
        taskId: null,
        notificationId: 'daily-review-reminder',
        revision: 2,
      },
      ctx,
    );

    expect(cancelDaily).toHaveBeenCalledWith('daily-review-reminder');
  });

  it('upserts recurring_task from cache without GET', async () => {
    const task = {
      id: 'task-1',
      title: 'Water',
      description: null,
      status: 'todo',
      streakCount: 0,
      lastCompletedAt: null,
      lastResetAt: new Date(),
      nextResetAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
      notificationEnabled: true,
      notificationTime: '09:00',
    };
    queryClient.setQueryData(recurringTasksQueryKey('token'), [task]);

    await applyReminderCommandOutboxItem(
      {
        id: '2',
        userId: 'u',
        deviceId: 'd',
        platform: 'ANDROID',
        reminderType: 'recurring_task',
        command: ReminderCommand.Upsert,
        taskId: 'task-1',
        notificationId: 'notif-task-1',
        revision: 1,
      },
      ctx,
    );

    expect(fetchTask).not.toHaveBeenCalled();
    expect(syncRecurring).toHaveBeenCalledWith(
      expect.objectContaining({
        task,
        notificationId: 'notif-task-1',
      }),
    );
  });

  it('cancel recurring treats missing trigger as success via notificationId', async () => {
    await applyReminderCommandOutboxItem(
      {
        id: '3',
        userId: 'u',
        deviceId: 'd',
        platform: 'ANDROID',
        reminderType: 'recurring_task',
        command: ReminderCommand.Cancel,
        taskId: 'task-1',
        notificationId: 'notif-task-1',
        revision: 5,
      },
      ctx,
    );

    expect(cancelRecurring).toHaveBeenCalledWith('notif-task-1');
  });
});
