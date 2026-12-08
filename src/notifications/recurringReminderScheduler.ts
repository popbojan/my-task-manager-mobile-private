import type { TimestampTrigger } from '@notifee/react-native';
import { Linking } from 'react-native';
import type {
  RecurringReminderCopy,
  RecurringReminderTask,
  RecurringReminderTranslate,
} from '@/notifications/recurringReminderPlan';
import {
  buildReminderCopyForTask,
  isLegacyTimeGroupedReminderId,
  legacyHyphenatedReminderNotificationIdForTask,
  nextDailyReminderTimestampMs,
  RECURRING_REMINDER_ID_PREFIX,
  reminderNotificationIdForTask,
  reminderNotificationIdsForTask,
} from '@/notifications/recurringReminderPlan';
import { isValidNotificationTime } from '@/notifications/recurringNotificationTimeUtils';
import { RECURRING_REMINDER_OPEN_TAB } from '@/notifications/recurringReminderNavigation';
import {
  loadNotifeePackage,
  warnNotifeeUnavailable,
} from '@/notifications/notifeeBridge';

export const RECURRING_REMINDER_CHANNEL_ID = 'recurring-reminders';

/** AlarmManager writes can take seconds — keep a lead so we don't skip "now". */
const MIN_TRIGGER_LEAD_MS = 3_000;

let lastSyncedFingerprint: string | null = null;
/** Per trigger id — skip AlarmManager rewrite when this slot is unchanged. */
const lastSyncedItemFingerprintById = new Map<string, string>();
let syncInFlight: Promise<void> | null = null;
let cachedPermission: boolean | null = null;
let permissionInFlight: Promise<boolean> | null = null;
let cachedAlarmPermission: boolean | null = null;
let alarmPermissionInFlight: Promise<boolean> | null = null;
let reminderChannelReady = false;
let legacyTimeGroupedRemindersCleared = false;

export function reminderPlanFingerprint(
  reminders: RecurringReminderCopy[],
): string {
  return reminders
    .map(
      reminder =>
        `${reminder.id}|${reminder.timestamp}|${reminder.title}|${reminder.body}`,
    )
    .join('\n');
}

/** Stable slot identity — omit rolling next-fire timestamp so DAILY alarms aren't rewritten. */
function reminderItemFingerprint(reminder: RecurringReminderCopy): string {
  return `${reminder.notificationTime}|${reminder.title}|${reminder.body}`;
}

function isManagedReminderId(id: string): boolean {
  return id.startsWith(RECURRING_REMINDER_ID_PREFIX);
}

/** Sync read for instant form paint — may be null until first native check. */
export function getCachedRecurringReminderPermission(): boolean | null {
  return cachedPermission;
}

/** Sync read for Android exact-alarm gate — null until first native check. */
export function getCachedRecurringReminderAlarmPermission(): boolean | null {
  return cachedAlarmPermission;
}

function yieldToUi(): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, 0));
}

export async function requestRecurringReminderPermission(): Promise<boolean> {
  const notifeePkg = loadNotifeePackage();
  if (!notifeePkg) {
    warnNotifeeUnavailable('requestRecurringReminderPermission');
    cachedPermission = false;
    return false;
  }

  const { default: notifee, AuthorizationStatus } = notifeePkg;
  const settings = await notifee.requestPermission();
  const granted =
    settings.authorizationStatus === AuthorizationStatus.AUTHORIZED ||
    settings.authorizationStatus === AuthorizationStatus.PROVISIONAL;
  cachedPermission = granted;
  return granted;
}

export async function hasRecurringReminderPermission(
  options?: { refresh?: boolean },
): Promise<boolean> {
  if (!options?.refresh && cachedPermission !== null) {
    return cachedPermission;
  }

  if (permissionInFlight) {
    return permissionInFlight;
  }

  permissionInFlight = (async () => {
    const notifeePkg = loadNotifeePackage();
    if (!notifeePkg) {
      warnNotifeeUnavailable('hasRecurringReminderPermission');
      cachedPermission = false;
      return false;
    }

    const { default: notifee, AuthorizationStatus } = notifeePkg;
    const settings = await notifee.getNotificationSettings();
    const granted =
      settings.authorizationStatus === AuthorizationStatus.AUTHORIZED ||
      settings.authorizationStatus === AuthorizationStatus.PROVISIONAL;
    cachedPermission = granted;
    return granted;
  })().finally(() => {
    permissionInFlight = null;
  });

  return permissionInFlight;
}

/**
 * Android 12+: timestamp/AlarmManager triggers need SCHEDULE_EXACT_ALARM.
 * iOS / unsupported devices report NOT_SUPPORTED → treat as allowed.
 */
export async function hasRecurringReminderAlarmPermission(
  options?: { refresh?: boolean },
): Promise<boolean> {
  if (!options?.refresh && cachedAlarmPermission !== null) {
    return cachedAlarmPermission;
  }

  if (alarmPermissionInFlight) {
    return alarmPermissionInFlight;
  }

  alarmPermissionInFlight = (async () => {
    const notifeePkg = loadNotifeePackage();
    if (!notifeePkg) {
      warnNotifeeUnavailable('hasRecurringReminderAlarmPermission');
      cachedAlarmPermission = false;
      return false;
    }

    const { default: notifee, AndroidNotificationSetting } = notifeePkg;
    const settings = await notifee.getNotificationSettings();
    const alarm = settings.android?.alarm;
    const granted =
      alarm == null ||
      alarm === AndroidNotificationSetting.ENABLED ||
      alarm === AndroidNotificationSetting.NOT_SUPPORTED;
    cachedAlarmPermission = granted;
    return granted;
  })().finally(() => {
    alarmPermissionInFlight = null;
  });

  return alarmPermissionInFlight;
}

/** Let the press settle — opening settings in the same frame often no-ops on Android. */
function deferOpenSettings(): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, 80));
}

/** Opens the system screen for exact alarms / “Alarms & reminders”. */
export async function openRecurringReminderAlarmSettings(): Promise<void> {
  await deferOpenSettings();

  const notifeePkg = loadNotifeePackage();
  if (notifeePkg) {
    try {
      await notifeePkg.default.openAlarmPermissionSettings();
      return;
    } catch {
      // Fall through to app settings.
    }
  }

  await Linking.openSettings().catch(() => undefined);
}

/**
 * If exact alarms are disabled, open the system alarm settings once.
 * Returns whether alarms are allowed afterwards (may still be false if user backs out).
 */
export async function ensureRecurringReminderAlarmPermission(): Promise<boolean> {
  const allowed = await hasRecurringReminderAlarmPermission();
  if (allowed) {
    return true;
  }

  await openRecurringReminderAlarmSettings();
  return hasRecurringReminderAlarmPermission();
}

async function ensureReminderChannel(channelName: string): Promise<void> {
  if (reminderChannelReady) {
    return;
  }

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
  reminderChannelReady = true;
}

/** One-shot: drop old time-grouped triggers (`recurring-reminder-0900`). */
async function cancelLegacyTimeGroupedRemindersOnce(): Promise<void> {
  if (legacyTimeGroupedRemindersCleared) {
    return;
  }

  const notifeePkg = loadNotifeePackage();
  if (!notifeePkg) {
    return;
  }

  const notifee = notifeePkg.default;
  const ids = await notifee.getTriggerNotificationIds();
  for (const id of ids) {
    if (isLegacyTimeGroupedReminderId(id)) {
      await notifee.cancelTriggerNotification(id);
      lastSyncedItemFingerprintById.delete(id);
    }
  }
  legacyTimeGroupedRemindersCleared = true;
}

async function cancelTaskReminderIds(
  notifee: {
    cancelTriggerNotification: (id: string) => Promise<void>;
  },
  taskId: string,
): Promise<void> {
  for (const id of reminderNotificationIdsForTask(taskId)) {
    await notifee.cancelTriggerNotification(id);
    lastSyncedItemFingerprintById.delete(id);
  }
  lastSyncedFingerprint = null;
}

export async function cancelOneTaskRecurringReminder(
  taskId: string,
): Promise<void> {
  const notifeePkg = loadNotifeePackage();
  if (!notifeePkg) {
    return;
  }

  await cancelTaskReminderIds(notifeePkg.default, taskId);
}

/** Cancel by exact Notifee / outbox notificationId. Missing trigger = success. */
export async function cancelRecurringReminderByNotificationId(
  notificationId: string,
): Promise<void> {
  const notifeePkg = loadNotifeePackage();
  if (!notifeePkg || !notificationId.trim()) {
    return;
  }

  await notifeePkg.default
    .cancelTriggerNotification(notificationId)
    .catch(() => undefined);
  lastSyncedItemFingerprintById.delete(notificationId);
  lastSyncedFingerprint = null;
}

/**
 * Notifee can lag listing a brand-new trigger — retry before failing Speichern.
 */
async function waitForTriggerRegistered(
  notifee: { getTriggerNotificationIds: () => Promise<string[]> },
  triggerId: string,
): Promise<boolean> {
  const delaysMs = [0, 120, 280];
  for (const delayMs of delaysMs) {
    if (delayMs > 0) {
      await new Promise<void>(resolve => setTimeout(resolve, delayMs));
    }
    const ids = await notifee.getTriggerNotificationIds();
    if (ids.includes(triggerId)) {
      return true;
    }
  }
  return false;
}

/**
 * Profile-style: write or cancel exactly one task trigger.
 * Same channel / timestamp-lead / AlarmManager pattern as dailyOpenTasksReminder.
 * Throws when an enabled reminder cannot be scheduled (so Speichern does not
 * silently mark the schedule as synced).
 */
export async function syncOneTaskRecurringReminder(options: {
  task: RecurringReminderTask;
  timeZone: string;
  channelName: string;
  t: RecurringReminderTranslate;
  /** Server outbox notificationId — preferred over locally derived id. */
  notificationId?: string;
  /**
   * Outbox / idle path: avoid permission refresh + trigger polling so Notifee
   * does not stall the JS bridge right after save / navigation.
   */
  background?: boolean;
}): Promise<void> {
  const notifeePkg = loadNotifeePackage();
  if (!notifeePkg) {
    warnNotifeeUnavailable('syncOneTaskRecurringReminder');
    throw new Error('reminder-native-unavailable');
  }

  const { default: notifee, RepeatFrequency, TriggerType } = notifeePkg;
  const triggerId =
    options.notificationId?.trim() ||
    reminderNotificationIdForTask(options.task.id);
  const background = options.background === true;

  await cancelLegacyTimeGroupedRemindersOnce();

  if (
    !options.task.notificationEnabled ||
    !options.task.notificationTime ||
    !isValidNotificationTime(options.task.notificationTime)
  ) {
    if (options.notificationId?.trim()) {
      await cancelRecurringReminderByNotificationId(options.notificationId);
    }
    await cancelTaskReminderIds(notifee, options.task.id);
    return;
  }

  // Foreground/explicit: refresh OS flags. Background/outbox: use cache (fast).
  const [permissionGranted, alarmGranted] = await Promise.all([
    hasRecurringReminderPermission({ refresh: !background }),
    hasRecurringReminderAlarmPermission({ refresh: !background }),
  ]);
  if (!permissionGranted) {
    await cancelTaskReminderIds(notifee, options.task.id);
    throw new Error('reminder-permission-denied');
  }
  if (!alarmGranted) {
    await cancelTaskReminderIds(notifee, options.task.id);
    throw new Error('reminder-alarm-denied');
  }

  const reminder = buildReminderCopyForTask(
    options.task,
    options.timeZone,
    options.t,
  );
  if (!reminder) {
    await cancelTaskReminderIds(notifee, options.task.id);
    throw new Error('reminder-plan-empty');
  }

  const itemFingerprint = reminderItemFingerprint(reminder);
  lastSyncedItemFingerprintById.delete(triggerId);

  // Profile: createChannel is idempotent — no forced channel reset.
  await ensureReminderChannel(options.channelName);

  // Profile overwrites the same id — only drop hyphenated legacy ids.
  const legacyId = legacyHyphenatedReminderNotificationIdForTask(
    options.task.id,
  );
  if (legacyId !== triggerId) {
    await notifee.cancelTriggerNotification(legacyId);
    lastSyncedItemFingerprintById.delete(legacyId);
  }

  // Same lead/roll as profile daily reminder (plan already handles Done→tomorrow).
  let timestamp = reminder.timestamp;
  if (timestamp <= Date.now() + MIN_TRIGGER_LEAD_MS) {
    const rolled = nextDailyReminderTimestampMs(
      reminder.notificationTime,
      options.timeZone,
      new Date(Date.now() + MIN_TRIGGER_LEAD_MS),
    );
    if (rolled === null || rolled <= Date.now()) {
      throw new Error('reminder-timestamp-invalid');
    }
    timestamp = rolled;
  }

  const trigger: TimestampTrigger = {
    type: TriggerType.TIMESTAMP,
    timestamp,
    repeatFrequency: RepeatFrequency.DAILY,
    alarmManager: {
      allowWhileIdle: true,
    },
  };

  await notifee.createTriggerNotification(
    {
      id: triggerId,
      title: reminder.title,
      body: reminder.body,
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

  // Outbox: skip polling — createTriggerNotification already returned; retry via outbox if needed.
  if (!background) {
    const registered = await waitForTriggerRegistered(notifee, triggerId);
    if (!registered) {
      throw new Error('reminder-trigger-missing');
    }
  }

  lastSyncedItemFingerprintById.set(triggerId, itemFingerprint);
  lastSyncedFingerprint = null;
}

export async function cancelRecurringReminderTriggers(): Promise<void> {
  const notifeePkg = loadNotifeePackage();
  if (!notifeePkg) {
    return;
  }

  const notifee = notifeePkg.default;
  const triggerIds = await notifee.getTriggerNotificationIds();
  const managedIds = triggerIds.filter(isManagedReminderId);
  for (const id of managedIds) {
    await notifee.cancelTriggerNotification(id);
    await yieldToUi();
  }
  lastSyncedFingerprint = null;
  lastSyncedItemFingerprintById.clear();
}

type SyncRecurringReminderOptions = {
  /**
   * When false, skip native work (legacy idle path). Callers that touch
   * AlarmManager must pass true — there is no background sync anymore.
   */
  force?: boolean;
  /** IANA timezone used to roll past-due plan timestamps forward. */
  timeZone: string;
};

function resolveLiveTriggerTimestamp(
  reminder: RecurringReminderCopy,
  timeZone: string,
  nowMs: number,
): number | null {
  if (reminder.timestamp > nowMs + MIN_TRIGGER_LEAD_MS) {
    return reminder.timestamp;
  }

  // Save/AlarmManager can outlast the planned minute — schedule the next slot.
  return nextDailyReminderTimestampMs(
    reminder.notificationTime,
    timeZone,
    new Date(nowMs + MIN_TRIGGER_LEAD_MS),
  );
}

/**
 * Apply the reminder plan to native triggers (AlarmManager).
 * Only call from explicit user reminder actions (form Save / delete / profile).
 * Never from AppState background/resume — that freezes the UI for many seconds.
 */
export async function syncRecurringReminderTriggers(
  reminders: RecurringReminderCopy[],
  channelName: string,
  options: SyncRecurringReminderOptions,
): Promise<void> {
  const force = options.force === true;
  const timeZone = options.timeZone;

  // No idle/background path — callers must opt in with force: true.
  if (!force) {
    return;
  }

  const fingerprint = reminderPlanFingerprint(reminders);
  if (fingerprint === lastSyncedFingerprint) {
    return;
  }

  if (syncInFlight) {
    await syncInFlight;
    if (fingerprint === lastSyncedFingerprint) {
      return;
    }
  }

  const run = (async () => {
    const notifeePkg = loadNotifeePackage();
    if (!notifeePkg) {
      warnNotifeeUnavailable('syncRecurringReminderTriggers');
      return;
    }

    const { default: notifee, RepeatFrequency, TriggerType } = notifeePkg;

    await ensureReminderChannel(channelName);
    await cancelLegacyTimeGroupedRemindersOnce();

    if (reminders.length === 0) {
      await cancelRecurringReminderTriggers();
      lastSyncedFingerprint = fingerprint;
      return;
    }

    const permissionGranted = await hasRecurringReminderPermission();
    if (!permissionGranted) {
      await cancelRecurringReminderTriggers();
      lastSyncedFingerprint = fingerprint;
      return;
    }

    // AlarmManager: reliable with app closed / after reboot; keep under Save/delete loaders.
    const desiredIds = new Set(reminders.map(reminder => reminder.id));
    const existingIds = await notifee.getTriggerNotificationIds();
    const staleIds = existingIds.filter(
      id => isManagedReminderId(id) && !desiredIds.has(id),
    );

    for (const id of staleIds) {
      await notifee.cancelTriggerNotification(id);
      lastSyncedItemFingerprintById.delete(id);
    }

    let scheduledCount = 0;
    for (const reminder of reminders) {
      const itemFingerprint = reminderItemFingerprint(reminder);
      if (lastSyncedItemFingerprintById.get(reminder.id) === itemFingerprint) {
        scheduledCount += 1;
        continue;
      }

      const timestamp = resolveLiveTriggerTimestamp(
        reminder,
        timeZone,
        Date.now(),
      );
      if (timestamp === null || timestamp <= Date.now()) {
        if (__DEV__) {
          console.warn(
            `[notifications] skipped trigger ${reminder.id} (${reminder.notificationTime}) — no future slot`,
          );
        }
        continue;
      }

      const trigger: TimestampTrigger = {
        type: TriggerType.TIMESTAMP,
        timestamp,
        repeatFrequency: RepeatFrequency.DAILY,
        alarmManager: {
          allowWhileIdle: true,
        },
      };

      await notifee.createTriggerNotification(
        {
          id: reminder.id,
          title: reminder.title,
          body: reminder.body,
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
      lastSyncedItemFingerprintById.set(reminder.id, itemFingerprint);
      scheduledCount += 1;
    }

    if (reminders.length > 0 && scheduledCount === 0) {
      // Don't mark synced — otherwise we never retry after a slow save past the minute.
      lastSyncedFingerprint = null;
      return;
    }

    lastSyncedFingerprint = fingerprint;
  })();

  syncInFlight = run.finally(() => {
    if (syncInFlight === run) {
      syncInFlight = null;
    }
  });

  await syncInFlight;
}

/** Force next sync even if the plan fingerprint matches (e.g. after permission grant). */
export function invalidateRecurringReminderSyncFingerprint(): void {
  lastSyncedFingerprint = null;
  lastSyncedItemFingerprintById.clear();
}

/**
 * Opens app-level notification settings (master toggle), not a single channel page.
 * Channel settings often have no switch when notifications are disabled for the app.
 */
export async function openRecurringReminderNotificationSettings(): Promise<void> {
  await deferOpenSettings();

  const notifeePkg = loadNotifeePackage();
  if (notifeePkg) {
    try {
      // No channelId → app notification screen with the main allow/deny switch.
      await notifeePkg.default.openNotificationSettings();
      return;
    } catch {
      // Fall through to app settings.
    }
  }

  await Linking.openSettings().catch(() => undefined);
}

