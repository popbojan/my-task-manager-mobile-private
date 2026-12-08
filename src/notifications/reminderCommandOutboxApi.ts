import { authApi } from '@/api/authClient';
import type { ReminderCommandOutboxItem } from '@/api/generated';
import { withDeviceConflictRetry } from '@/device/withDeviceConflictRetry';

/** GET outbox — id + platform; conflict retry rotates device id once. */
export async function fetchReminderCommandOutbox(): Promise<
  ReminderCommandOutboxItem[]
> {
  return withDeviceConflictRetry(headers =>
    authApi.getReminderCommandOutbox({
      xDeviceId: headers.xDeviceId,
      xDevicePlatform: headers.xDevicePlatform,
    }),
  );
}

export async function ackReminderCommandOutboxEntry(
  id: string,
  revision: number,
): Promise<void> {
  await withDeviceConflictRetry(headers =>
    authApi.ackReminderCommandOutbox({
      id,
      xDeviceId: headers.xDeviceId,
      xDevicePlatform: headers.xDevicePlatform,
      ackReminderCommandOutboxRequest: { revision },
    }),
  );
}
