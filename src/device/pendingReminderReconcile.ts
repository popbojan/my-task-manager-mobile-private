import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Marker: this installation id changed (or came back from Block Store), so the
 * local Android alarms may not match this device's server-side reminder state.
 * Value: `<mode>:<deviceId>`.
 */
const PENDING_KEY = '@mtm/reminder-reconcile-pending';
/** One-time sweep for installs that changed id before this marker existed. */
const SWEEP_DONE_KEY = '@mtm/reminder-reconcile-sweep-v1';

export type ReminderReconcileMode =
  /** Same id came back (Block Store) — local alarms are gone, server has them. */
  | 'restored'
  /** New id — old local alarms may still ring; adopt them or drop them. */
  | 'new_id';

export type PendingReminderReconcile = {
  mode: ReminderReconcileMode;
  /** Exact stored value (or `sweep`) — pass back to clear. */
  raw: string;
};

const SWEEP_RAW = 'sweep';

export async function markPendingReminderReconcile(
  mode: ReminderReconcileMode,
  deviceId: string,
): Promise<void> {
  try {
    await AsyncStorage.setItem(PENDING_KEY, `${mode}:${deviceId}`);
  } catch {
    // best effort
  }
}

export async function getPendingReminderReconcile(): Promise<PendingReminderReconcile | null> {
  try {
    const raw = await AsyncStorage.getItem(PENDING_KEY);
    if (raw) {
      const mode: ReminderReconcileMode = raw.startsWith('restored:')
        ? 'restored'
        : 'new_id';
      return { mode, raw };
    }

    if ((await AsyncStorage.getItem(SWEEP_DONE_KEY)) !== '1') {
      return { mode: 'new_id', raw: SWEEP_RAW };
    }
  } catch {
    // ignore — try again next launch
  }
  return null;
}

/**
 * Clears only the marker we processed; a newer id change during the run keeps
 * its own marker so it is handled on the next pass.
 */
export async function clearPendingReminderReconcile(
  pending: PendingReminderReconcile,
): Promise<void> {
  try {
    await AsyncStorage.setItem(SWEEP_DONE_KEY, '1');
    if (pending.raw === SWEEP_RAW) {
      return;
    }
    if ((await AsyncStorage.getItem(PENDING_KEY)) === pending.raw) {
      await AsyncStorage.removeItem(PENDING_KEY);
    }
  } catch {
    // ignore
  }
}