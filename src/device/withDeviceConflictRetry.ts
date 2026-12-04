import { rotateDeviceId } from '@/device/deviceId';
import { isAuthDeviceConflictError } from '@/device/authDeviceConflictRetry';
import {
  getAuthDeviceHeaders,
  type DeviceRequestHeaders,
} from '@/device/deviceRequestHeaders';

/**
 * Runs a device-header request; on PLATFORM/MODEL mismatch rotates the
 * installation id once and retries with fresh headers.
 */
export async function withDeviceConflictRetry<T>(
  run: (headers: DeviceRequestHeaders) => Promise<T>,
  getHeaders: () => Promise<DeviceRequestHeaders> = getAuthDeviceHeaders,
): Promise<T> {
  try {
    return await run(await getHeaders());
  } catch (error) {
    if (!(await isAuthDeviceConflictError(error))) {
      throw error;
    }

    await rotateDeviceId();
    return run(await getHeaders());
  }
}
