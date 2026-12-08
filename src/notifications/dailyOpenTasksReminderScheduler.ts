import type { TimestampTrigger } from '@notifee/react-native';
import { nextDailyReminderTimestampMs } from '@/notifications/recurringReminderPlan';
import { RECURRING_REMINDER_OPEN_TAB } from '@/notifications/recurringReminderNavigation';
import {
  hasRecurringReminderPermission,
  RECURRING_REMINDER_CHANNEL_ID,
} from '@/notifications/recurringReminderScheduler';
import {
  loadNotifeePackage,
  warnNotifeeUnavailable,
} from '@/notifications/notifeeBridge';
import { isValidNotificationTime } from '@/notifications/recurringNotificationTimeUtils';

/** Stable id — matches API outbox `notificationId` for daily_review. */
export const DAILY_REVIEW_REMINDER_ID = 'daily-review-reminder';
/** Pre-1.17.18 local id — cancel on upsert/cancel so upgrades leave no orphans. */
export const LEGACY_DAILY_OPEN_TASKS_REMINDER_ID = 'daily-open-tasks-reminder';

/** @deprecated Use DAILY_REVIEW_REMINDER_ID */
export const DAILY_OPEN_TASKS_REMINDER_ID = DAILY_REVIEW_REMINDER_ID;

const MIN_TRIGGER_LEAD_MS = 3_000;

export type SyncDailyOpenTasksReminderOptions = {
  enabled: boolean;
  notificationTime: string;
  title: string;
  body: string;
  timeZone: string;
  channelName: string;
  /** When set (outbox), use server notificationId as Notifee trigger id. */
  notificationId?: string;
  /**
   * Outbox upsert: throw when an enabled reminder cannot be scheduled so the
   * entry stays open (do not ack). Default false for legacy flush callers.
   */
  failIfNotScheduled?: boolean;
}

async function ensureChannel(channelName: string): Promise<void> {
  const notifeePkg = loadNotifeePackage();
  if (!notifeePkg) {
    return;
  }

  const { default: notifee, AndroidImportance } = notifeePkg;
  await notifee.createChannel({
    id: RECURRING_REMINDER_CHANNEL_ID,
    name: channelName,
    importance: AndroidImportance.HIGH,
  });
}

export async function cancelDailyOpenTasksReminderTrigger(
  notificationId: string = DAILY_REVIEW_REMINDER_ID,
): Promise<void> {
  const notifeePkg = loadNotifeePackage();
  if (!notifeePkg) {
    return;
  }

  const notifee = notifeePkg.default;
  await notifee.cancelTriggerNotification(notificationId);
  if (notificationId !== LEGACY_DAILY_OPEN_TASKS_REMINDER_ID) {
    await notifee
      .cancelTriggerNotification(LEGACY_DAILY_OPEN_TASKS_REMINDER_ID)
      .catch(() => undefined);
  }
}

export async function syncDailyOpenTasksReminderTrigger(
  options: SyncDailyOpenTasksReminderOptions,
): Promise<void> {
  const notifeePkg = loadNotifeePackage();
  if (!notifeePkg) {
    warnNotifeeUnavailable('syncDailyOpenTasksReminderTrigger');
    if (options.failIfNotScheduled && options.enabled) {
      throw new Error('reminder-native-unavailable');
    }
    return;
  }

  const { default: notifee, RepeatFrequency, TriggerType } = notifeePkg;
  const triggerId =
    options.notificationId?.trim() || DAILY_REVIEW_REMINDER_ID;
  const failIfNotScheduled = options.failIfNotScheduled === true;

  if (
    !options.enabled ||
    !isValidNotificationTime(options.notificationTime)
  ) {
    await cancelDailyOpenTasksReminderTrigger(triggerId);
    return;
  }

  const permissionGranted = await hasRecurringReminderPermission();
  if (!permissionGranted) {
    await cancelDailyOpenTasksReminderTrigger(triggerId);
    if (failIfNotScheduled) {
      throw new Error('reminder-permission-denied');
    }
    return;
  }

  await ensureChannel(options.channelName);

  let timestamp = nextDailyReminderTimestampMs(
    options.notificationTime,
    options.timeZone,
  );
  if (timestamp === null) {
    await cancelDailyOpenTasksReminderTrigger(triggerId);
    if (failIfNotScheduled) {
      throw new Error('reminder-timestamp-invalid');
    }
    return;
  }

  if (timestamp <= Date.now() + MIN_TRIGGER_LEAD_MS) {
    timestamp = nextDailyReminderTimestampMs(
      options.notificationTime,
      options.timeZone,
      new Date(Date.now() + MIN_TRIGGER_LEAD_MS),
    );
    if (timestamp === null || timestamp <= Date.now()) {
      await cancelDailyOpenTasksReminderTrigger(triggerId);
      if (failIfNotScheduled) {
        throw new Error('reminder-timestamp-invalid');
      }
      return;
    }
  }

  const trigger: TimestampTrigger = {
    type: TriggerType.TIMESTAMP,
    timestamp,
    repeatFrequency: RepeatFrequency.DAILY,
    alarmManager: {
      allowWhileIdle: true,
    },
  };

  if (triggerId !== LEGACY_DAILY_OPEN_TASKS_REMINDER_ID) {
    await notifee
      .cancelTriggerNotification(LEGACY_DAILY_OPEN_TASKS_REMINDER_ID)
      .catch(() => undefined);
  }
  if (triggerId !== DAILY_REVIEW_REMINDER_ID) {
    await notifee
      .cancelTriggerNotification(DAILY_REVIEW_REMINDER_ID)
      .catch(() => undefined);
  }

  await notifee.createTriggerNotification(
    {
      id: triggerId,
      title: options.title,
      body: options.body,
      data: {
        openTab: RECURRING_REMINDER_OPEN_TAB,
      },
      android: {
        channelId: RECURRING_REMINDER_CHANNEL_ID,
        pressAction: {
          id: 'default',
          launchActivity: 'default',
        },
        smallIcon: 'ic_stat_notify',
      },
    },
    trigger,
  );
}
