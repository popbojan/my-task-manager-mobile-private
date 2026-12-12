import { rotateDeviceId } from '@/device/deviceId';
import { isAuthDeviceConflictError } from '@/device/authDeviceConflictRetry';
import { resolveAlreadyRegisteredRetryHeaders } from '@/device/deviceAlreadyRegistered';
import {
  getAuthDeviceHeaders,
  type DeviceRequestHeaders,
} from '@/device/deviceRequestHeaders';

export type DeviceConflictRetryOptions = {
  /**
   * Also recover from DEVICE_ALREADY_REGISTERED (adopt the backend deviceId,
   * retry once). Enable ONLY for operations the contract (v1.17.20) lists with
   * that error — the recurring-task endpoints. Off for the reminder outbox.
   */
  recoverAlreadyRegistered?: boolean;
};

/**
 * Runs a device-header request; on PLATFORM/MODEL mismatch rotates the
 * installation id once and retries with fresh headers. With
 * `recoverAlreadyRegistered`, DEVICE_ALREADY_REGISTERED instead adopts the
 * backend id and retries once (error of that retry is rethrown as is).
 */
export async function withDeviceConflictRetry<T>(
  run: (headers: DeviceRequestHeaders) => Promise<T>,
  getHeaders: () => Promise<DeviceRequestHeaders> = getAuthDeviceHeaders,
  options: DeviceConflictRetryOptions = {},
): Promise<T> {
  const headers = await getHeaders();
  try {
    return await run(headers);
  } catch (error) {
    if (options.recoverAlreadyRegistered) {
      const adoptedHeaders = await resolveAlreadyRegisteredRetryHeaders(
        error,
        headers,
      );
      if (adoptedHeaders) {
        return run(adoptedHeaders);
      }
    }

    if (!(await isAuthDeviceConflictError(error))) {
      throw error;
    }

    await rotateDeviceId();
    return run(await getHeaders());
  }
}
