import {
  DevicePlatform,
  ReminderCommand,
  type RecurringTask,
  type ReminderCommandOutboxItem,
  type User,
} from '@/api/generated';
import {
  applyReminderCommandOutboxItem,
  type ApplyReminderOutboxContext,
} from '@/notifications/applyReminderCommandOutboxItem';
import { DAILY_REVIEW_REMINDER_ID } from '@/notifications/dailyOpenTasksReminderScheduler';
import { reminderNotificationIdForTask } from '@/notifications/recurringReminderPlan';
import { recurringTasksQueryKey } from '@/recurring/recurringQueryKeys';
import { getRecurringTasks } from '@/recurring/recurringTasksApi';
import {
  currentUserQueryKey,
  loadCurrentUserWithTimezoneSync,
} from '@/user/currentUserQuery';
import { isPremiumPreviewTask } from '@/utils/recurringPremiumPreview';

const BETWEEN_ITEMS_MS = 250;

function pause(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function syntheticItem(
  partial:
    | { reminderType: 'daily_review'; notificationId: string }
    | { reminderType: 'recurring_task'; notificationId: string; taskId: string },
): ReminderCommandOutboxItem {
  return {
    id: `local-reconcile-${partial.notificationId}`,
    userId: '',
    deviceId: '',
    platform: DevicePlatform.Android,
    command: ReminderCommand.Upsert,
    taskId: 'taskId' in partial ? partial.taskId : null,
    revision: 0,
    ...partial,
  } as unknown as ReminderCommandOutboxItem;
}

async function applySafely(
  item: ReminderCommandOutboxItem,
  ctx: ApplyReminderOutboxContext,
): Promise<void> {
  try {
    await applyReminderCommandOutboxItem(item, ctx);
  } catch (error) {
    // One broken reminder must not stop the others.
    if (__DEV__) {
      console.warn('[reminder-reconcile] apply failed', item.id, error);
    }
  }
}

/**
 * After a reinstall the installation id can come back from Block Store, so the
 * server still has this device's reminders ON — but the local Android alarms
 * are gone. Re-create them from the server state (same apply path as the
 * outbox, no ack). Best effort; `isCancelled` stops it on logout.
 */
export async function reconcileRemindersAfterDeviceRecovery(
  ctx: ApplyReminderOutboxContext,
  isCancelled: () => boolean,
): Promise<void> {
  const { queryClient, accessToken } = ctx;

  const cachedUser = queryClient.getQueryData<User>(
    currentUserQueryKey(accessToken),
  );
  const user: User =
    cachedUser ??
    (await queryClient.fetchQuery<User>({
      queryKey: currentUserQueryKey(accessToken),
      queryFn: () => loadCurrentUserWithTimezoneSync(queryClient, accessToken),
      staleTime: Number.POSITIVE_INFINITY,
    }));
  if (isCancelled()) {
    return;
  }

  if (ctx.hasPremiumAccess && user.device?.dailyReviewNotificationEnabled === true) {
    await applySafely(
      syntheticItem({
        reminderType: 'daily_review',
        notificationId: DAILY_REVIEW_REMINDER_ID,
      }),
      ctx,
    );
    await pause(BETWEEN_ITEMS_MS);
  }

  if (!ctx.hasPremiumAccess || isCancelled()) {
    return;
  }

  const tasks: RecurringTask[] = await getRecurringTasks();
  queryClient.setQueryData(recurringTasksQueryKey(accessToken), tasks);

  for (const task of tasks) {
    if (isCancelled()) {
      return;
    }
    if (!task.notificationEnabled || isPremiumPreviewTask(task.id)) {
      continue;
    }

    await applySafely(
      syntheticItem({
        reminderType: 'recurring_task',
        notificationId: reminderNotificationIdForTask(task.id),
        taskId: task.id,
      }),
      ctx,
    );
    await pause(BETWEEN_ITEMS_MS);
  }
}
