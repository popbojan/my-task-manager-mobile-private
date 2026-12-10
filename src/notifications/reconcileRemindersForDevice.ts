import {
  DevicePlatform,
  ReminderCommand,
  type RecurringTask,
  type ReminderCommandOutboxItem,
  type User,
} from '@/api/generated';
import type { ReminderReconcileMode } from '@/device/pendingReminderReconcile';
import {
  applyReminderCommandOutboxItem,
  type ApplyReminderOutboxContext,
} from '@/notifications/applyReminderCommandOutboxItem';
import { dailyOpenTasksReminderPrefsFromUser } from '@/notifications/dailyOpenTasksReminderPrefs';
import { DAILY_REVIEW_REMINDER_ID } from '@/notifications/dailyOpenTasksReminderScheduler';
import {
  cancelManagedReminderTrigger,
  findDailyReviewTrigger,
  readLocalReminderTriggers,
  triggerLocalTime,
  type LocalReminderTrigger,
} from '@/notifications/localReminderTriggers';
import { waitForReminderNativeWindow } from '@/notifications/processReminderCommandOutbox';
import {
  reminderNotificationIdForTask,
  reminderNotificationIdsForTask,
} from '@/notifications/recurringReminderPlan';
import { recurringTasksQueryKey } from '@/recurring/recurringQueryKeys';
import {
  getRecurringTasks,
  updateRecurringTask,
} from '@/recurring/recurringTasksApi';
import {
  currentUserQueryKey,
  loadCurrentUserWithTimezoneSync,
} from '@/user/currentUserQuery';
import {
  applyPreferencesToCurrentUser,
  patchUserPreferences,
} from '@/user/userPreferences';
import { isPremiumPreviewTask } from '@/utils/recurringPremiumPreview';

const IS_JEST = Boolean(
  (globalThis as { process?: { env?: Record<string, string | undefined> } })
    .process?.env?.JEST_WORKER_ID,
);
/** Same breather as the outbox between native writes. */
const BETWEEN_ITEMS_MS = IS_JEST ? 0 : 250;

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
 * Cancel local managed alarms the server does not want on this device.
 * One native write per UI-idle window — never a burst.
 */
async function pruneStaleTriggers(
  existing: LocalReminderTrigger[],
  desiredIds: Set<string>,
  isCancelled: () => boolean,
): Promise<void> {
  for (const trigger of existing) {
    if (desiredIds.has(trigger.id)) {
      continue;
    }
    await waitForReminderNativeWindow(isCancelled);
    if (isCancelled()) {
      return;
    }
    await cancelManagedReminderTrigger(trigger.id).catch(() => undefined);
    await pause(BETWEEN_ITEMS_MS);
  }
}

type AdoptResult = { user: User; tasks: RecurringTask[] };

/**
 * New installation id, but alarms from the previous id still exist on the
 * phone. Where the new device has NO reminder configured yet, copy what the
 * old alarms were doing onto the new device (server calls only — the alarms
 * themselves already exist). Never overrides settings made under the new id.
 */
async function adoptLocalRemindersOnServer(
  ctx: ApplyReminderOutboxContext,
  user: User,
  tasks: RecurringTask[],
  local: LocalReminderTrigger[],
  isCancelled: () => boolean,
): Promise<AdoptResult> {
  let nextUser = user;
  const nextTasks = [...tasks];

  const dailyLocal = findDailyReviewTrigger(local);
  if (dailyLocal && user.device?.dailyReviewNotificationEnabled == null) {
    const time = triggerLocalTime(dailyLocal.timestamp, user.timezone);
    if (time) {
      try {
        const preferences = await patchUserPreferences(
          ctx.queryClient,
          ctx.accessToken,
          {
            dailyReviewNotificationEnabled: true,
            dailyReviewNotificationTime: time,
          },
        );
        nextUser = applyPreferencesToCurrentUser(user, preferences);
      } catch {
        // Leave the daily alarm; prune below decides from server state.
      }
    }
  }

  const localById = new Map(local.map(trigger => [trigger.id, trigger]));
  for (let index = 0; index < nextTasks.length; index += 1) {
    if (isCancelled()) {
      break;
    }

    const task = nextTasks[index];
    // Already configured under the new id (enabled, or a remembered time).
    if (
      task.notificationEnabled ||
      task.notificationTime != null ||
      isPremiumPreviewTask(task.id)
    ) {
      continue;
    }

    const trigger = reminderNotificationIdsForTask(task.id)
      .map(id => localById.get(id))
      .find(Boolean);
    const time = trigger ? triggerLocalTime(trigger.timestamp, user.timezone) : null;
    if (!time) {
      continue;
    }

    try {
      nextTasks[index] = await updateRecurringTask(task.id, {
        notificationEnabled: true,
        notificationTime: time,
      });
    } catch {
      continue;
    }
    await pause(BETWEEN_ITEMS_MS);
  }

  return { user: nextUser, tasks: nextTasks };
}

/**
 * Make this phone's local Android alarms match this device's server-side
 * reminder state, after the installation id changed:
 *
 * - `restored`: same id came back from Block Store, local alarms are gone →
 *   re-create them from the server.
 * - `new_id`: new id; old alarms may still ring → first adopt them onto the
 *   new device where it has nothing configured, then re-create missing alarms
 *   and cancel every managed alarm the server does not want.
 *
 * Runs entirely in the background: network on the JS event loop, every native
 * (Notifee/AlarmManager) write waits for a UI-idle window and is spaced out —
 * same discipline as the reminder outbox. Throws only on network failure so
 * the caller can retry next launch. Returns false when cancelled.
 */
export async function reconcileRemindersForDevice(
  ctx: ApplyReminderOutboxContext,
  mode: ReminderReconcileMode,
  isCancelled: () => boolean,
): Promise<boolean> {
  const { queryClient, accessToken } = ctx;

  // Without premium no reminder may ring — drop leftovers, no server calls.
  if (!ctx.hasPremiumAccess) {
    await waitForReminderNativeWindow(isCancelled);
    if (isCancelled()) {
      return false;
    }
    const leftovers = await readLocalReminderTriggers();
    if (leftovers) {
      await pruneStaleTriggers(leftovers, new Set(), isCancelled);
    }
    return !isCancelled();
  }

  const cachedUser = queryClient.getQueryData<User>(
    currentUserQueryKey(accessToken),
  );
  let user: User =
    cachedUser ??
    (await queryClient.fetchQuery<User>({
      queryKey: currentUserQueryKey(accessToken),
      queryFn: () => loadCurrentUserWithTimezoneSync(queryClient, accessToken),
      staleTime: Number.POSITIVE_INFINITY,
    }));
  let tasks: RecurringTask[] = await getRecurringTasks();
  if (isCancelled()) {
    return false;
  }

  await waitForReminderNativeWindow(isCancelled);
  if (isCancelled()) {
    return false;
  }
  const local = await readLocalReminderTriggers();

  if (mode === 'new_id' && local && local.length > 0) {
    const adopted = await adoptLocalRemindersOnServer(
      ctx,
      user,
      tasks,
      local,
      isCancelled,
    );
    user = adopted.user;
    tasks = adopted.tasks;
    if (isCancelled()) {
      return false;
    }
  }

  // apply* reads user/tasks from the cache.
  queryClient.setQueryData<User>(currentUserQueryKey(accessToken), user);
  queryClient.setQueryData(recurringTasksQueryKey(accessToken), tasks);

  const existingIds = new Set((local ?? []).map(trigger => trigger.id));
  const desiredIds = new Set<string>();

  if (dailyOpenTasksReminderPrefsFromUser(user).enabled) {
    desiredIds.add(DAILY_REVIEW_REMINDER_ID);
    if (!existingIds.has(DAILY_REVIEW_REMINDER_ID)) {
      await waitForReminderNativeWindow(isCancelled);
      if (isCancelled()) {
        return false;
      }
      await applySafely(
        syntheticItem({
          reminderType: 'daily_review',
          notificationId: DAILY_REVIEW_REMINDER_ID,
        }),
        ctx,
      );
      await pause(BETWEEN_ITEMS_MS);
    }
  }

  for (const task of tasks) {
    if (isCancelled()) {
      return false;
    }
    if (!task.notificationEnabled || isPremiumPreviewTask(task.id)) {
      continue;
    }

    const notificationId = reminderNotificationIdForTask(task.id);
    desiredIds.add(notificationId);
    if (existingIds.has(notificationId)) {
      continue;
    }

    await waitForReminderNativeWindow(isCancelled);
    if (isCancelled()) {
      return false;
    }
    await applySafely(
      syntheticItem({
        reminderType: 'recurring_task',
        notificationId,
        taskId: task.id,
      }),
      ctx,
    );
    await pause(BETWEEN_ITEMS_MS);
  }

  // Only prune when we could read the local state (never destructive blind).
  if (local) {
    await pruneStaleTriggers(local, desiredIds, isCancelled);
  }

  return !isCancelled();
}
