import {
  cancelDailyOpenTasksReminderTrigger,
  DAILY_REVIEW_REMINDER_ID,
  LEGACY_DAILY_OPEN_TASKS_REMINDER_ID,
} from '@/notifications/dailyOpenTasksReminderScheduler';
import { loadNotifeePackage } from '@/notifications/notifeeBridge';
import { isValidNotificationTime } from '@/notifications/recurringNotificationTimeUtils';
import {
  RECURRING_REMINDER_ID_PREFIX,
} from '@/notifications/recurringReminderPlan';
import { cancelRecurringReminderByNotificationId } from '@/notifications/recurringReminderScheduler';
import {
  readLocalTimeParts,
  resolveRecurringResetTimezone,
} from '@/recurring/recurringResetPollingUtils';

export type LocalReminderTrigger = {
  id: string;
  /** Next fire time (DAILY repeat) — absent when Notifee omits it. */
  timestamp: number | null;
};

/** Only triggers this app manages (daily review + per-task recurring). */
export function isManagedReminderTriggerId(id: string): boolean {
  return (
    id === DAILY_REVIEW_REMINDER_ID ||
    id === LEGACY_DAILY_OPEN_TASKS_REMINDER_ID ||
    id.startsWith(RECURRING_REMINDER_ID_PREFIX)
  );
}

function isDailyReviewId(id: string): boolean {
  return id === DAILY_REVIEW_REMINDER_ID || id === LEGACY_DAILY_OPEN_TASKS_REMINDER_ID;
}

/**
 * Managed alarms currently scheduled on this device. Returns null when Notifee
 * is unavailable or the read fails (callers must then do nothing destructive).
 */
export async function readLocalReminderTriggers(): Promise<
  LocalReminderTrigger[] | null
> {
  const notifeePkg = loadNotifeePackage();
  if (!notifeePkg) {
    return null;
  }

  try {
    const triggered = await notifeePkg.default.getTriggerNotifications();
    const result: LocalReminderTrigger[] = [];
    for (const entry of triggered) {
      const id = entry.notification?.id;
      if (!id || !isManagedReminderTriggerId(id)) {
        continue;
      }
      const trigger = entry.trigger as { timestamp?: number } | undefined;
      result.push({
        id,
        timestamp:
          typeof trigger?.timestamp === 'number' ? trigger.timestamp : null,
      });
    }
    return result;
  } catch {
    return null;
  }
}

/** `HH:mm` of a trigger's fire time in the user's timezone, or null if unusable. */
export function triggerLocalTime(
  timestamp: number | null,
  timeZone: string | null | undefined,
): string | null {
  if (timestamp == null || !Number.isFinite(timestamp)) {
    return null;
  }

  const parts = readLocalTimeParts(
    new Date(timestamp),
    resolveRecurringResetTimezone(timeZone),
  );
  const time = `${String(parts.hour).padStart(2, '0')}:${String(parts.minute).padStart(2, '0')}`;
  return isValidNotificationTime(time) ? time : null;
}

export function findDailyReviewTrigger(
  triggers: LocalReminderTrigger[],
): LocalReminderTrigger | undefined {
  return triggers.find(trigger => isDailyReviewId(trigger.id));
}

/** Cancel one managed trigger by id (missing trigger = success). */
export async function cancelManagedReminderTrigger(id: string): Promise<void> {
  if (isDailyReviewId(id)) {
    await cancelDailyOpenTasksReminderTrigger(id);
    return;
  }
  await cancelRecurringReminderByNotificationId(id);
}
