import type { QueryClient } from '@tanstack/react-query';
import {
  ReminderCommand,
  type RecurringTask,
  type ReminderCommandOutboxItem,
  type User,
} from '@/api/generated';
import {
  dailyOpenTasksReminderPrefsFromUser,
  saveDailyOpenTasksReminderPrefs,
} from '@/notifications/dailyOpenTasksReminderPrefs';
import {
  cancelDailyOpenTasksReminderTrigger,
  DAILY_REVIEW_REMINDER_ID,
  syncDailyOpenTasksReminderTrigger,
} from '@/notifications/dailyOpenTasksReminderScheduler';
import {
  cancelRecurringReminderByNotificationId,
  syncOneTaskRecurringReminder,
} from '@/notifications/recurringReminderScheduler';
import type { TranslationKey } from '@/i18n/locales/de';
import { getRecurringTask } from '@/recurring/recurringTasksApi';
import {
  recurringTaskQueryKey,
  recurringTasksQueryKey,
} from '@/recurring/recurringQueryKeys';
import { currentUserQueryKey } from '@/user/currentUserQuery';
import { getDeviceTimezone } from '@/user/deviceTimezone';

type Translate = (
  key: TranslationKey,
  params?: Record<string, string>,
) => string;

export type ApplyReminderOutboxContext = {
  queryClient: QueryClient;
  accessToken: string;
  t: Translate;
  hasPremiumAccess: boolean;
};

function resolveTimezone(user: User | undefined): string {
  const fromUser = user?.timezone?.trim();
  return fromUser || getDeviceTimezone();
}

async function applyDailyReviewUpsert(
  item: ReminderCommandOutboxItem & { reminderType: 'daily_review' },
  ctx: ApplyReminderOutboxContext,
): Promise<void> {
  const user = ctx.queryClient.getQueryData<User>(
    currentUserQueryKey(ctx.accessToken),
  );
  const prefs = dailyOpenTasksReminderPrefsFromUser(user ?? { device: null });
  await saveDailyOpenTasksReminderPrefs(prefs).catch(() => undefined);

  const enabled = ctx.hasPremiumAccess && prefs.enabled;
  await syncDailyOpenTasksReminderTrigger({
    enabled,
    notificationTime: prefs.notificationTime,
    title: ctx.t('profile.notifications.reminderTitle'),
    body: ctx.t('profile.notifications.reminderBody'),
    timeZone: resolveTimezone(user),
    channelName: ctx.t('recurring.reminder.channelName'),
    notificationId: item.notificationId || DAILY_REVIEW_REMINDER_ID,
    failIfNotScheduled: enabled,
  });
}

async function applyDailyReviewCancel(
  item: ReminderCommandOutboxItem & { reminderType: 'daily_review' },
): Promise<void> {
  await cancelDailyOpenTasksReminderTrigger(
    item.notificationId || DAILY_REVIEW_REMINDER_ID,
  );
}

async function resolveRecurringTask(
  taskId: string,
  ctx: ApplyReminderOutboxContext,
): Promise<RecurringTask | null> {
  const cachedList = ctx.queryClient.getQueryData<RecurringTask[]>(
    recurringTasksQueryKey(ctx.accessToken),
  );
  const fromList = cachedList?.find(task => task.id === taskId);
  if (fromList) {
    return fromList;
  }

  const cachedOne = ctx.queryClient.getQueryData<RecurringTask>(
    recurringTaskQueryKey(taskId),
  );
  if (cachedOne) {
    return cachedOne;
  }

  try {
    const task = await getRecurringTask(taskId);
    ctx.queryClient.setQueryData(recurringTaskQueryKey(taskId), task);
    return task;
  } catch {
    return null;
  }
}

async function applyRecurringUpsert(
  item: ReminderCommandOutboxItem & { reminderType: 'recurring_task' },
  ctx: ApplyReminderOutboxContext,
): Promise<void> {
  const task = await resolveRecurringTask(item.taskId, ctx);
  if (!task) {
    throw new Error('reminder-outbox-task-missing');
  }

  const user = ctx.queryClient.getQueryData<User>(
    currentUserQueryKey(ctx.accessToken),
  );

  await syncOneTaskRecurringReminder({
    task,
    timeZone: resolveTimezone(user),
    channelName: ctx.t('recurring.reminder.channelName'),
    t: (key, params) => ctx.t(key, params),
    notificationId: item.notificationId,
    background: true,
  });
}

async function applyRecurringCancel(
  item: ReminderCommandOutboxItem & { reminderType: 'recurring_task' },
): Promise<void> {
  await cancelRecurringReminderByNotificationId(item.notificationId);
}

/**
 * Apply one outbox command locally. Throws on failure (caller must not ack).
 * cancel with missing trigger is success.
 */
export async function applyReminderCommandOutboxItem(
  item: ReminderCommandOutboxItem,
  ctx: ApplyReminderOutboxContext,
): Promise<void> {
  if (item.reminderType === 'daily_review') {
    if (item.command === ReminderCommand.Cancel) {
      await applyDailyReviewCancel(item);
      return;
    }
    await applyDailyReviewUpsert(item, ctx);
    return;
  }

  if (item.command === ReminderCommand.Cancel) {
    await applyRecurringCancel(item);
    return;
  }
  await applyRecurringUpsert(item, ctx);
}
