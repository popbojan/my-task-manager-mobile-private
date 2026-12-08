type ReminderOutboxRequestListener = () => void;

const listeners = new Set<ReminderOutboxRequestListener>();

/**
 * Ask the mounted ReminderCommandOutboxBootstrap to schedule a sync with a
 * real translator / premium context. Safe to call from non-React modules.
 */
export function requestReminderCommandOutboxSync(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeReminderCommandOutboxRequests(
  listener: ReminderOutboxRequestListener,
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
