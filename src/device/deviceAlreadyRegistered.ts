import { adoptDeviceId } from '@/device/deviceId';
import type { DeviceRequestHeaders } from '@/device/deviceRequestHeaders';
import { isApiConflictError, parseApiErrorBody } from '@/utils/apiError';

/**
 * API contract v1.17.20 — `DeviceAlreadyRegisteredError`: HTTP 409,
 * `code: DEVICE_ALREADY_REGISTERED`, required `deviceId` (string, minLength 1).
 *
 * Only these operations may return it (they accept X-Device-Android-Id and
 * reference AuthDeviceConflict / RecurringTaskWriteConflict):
 * requestOtp, loginWithOtp, updateUserPreferences, getRecurringTasks,
 * getRecurringTask, createRecurringTask, updateRecurringTask,
 * deleteRecurringTask. Do NOT wire this into other calls (GET /users/me,
 * reminder outbox, …) — the contract does not define it there.
 */
export const DEVICE_ALREADY_REGISTERED_CODE = 'DEVICE_ALREADY_REGISTERED';

/** Non-empty and safe to send as an HTTP header value (visible ASCII, no spaces). */
export function isValidBackendDeviceId(value: unknown): value is string {
  return typeof value === 'string' && /^[\x21-\x7e]+$/.test(value);
}

/**
 * The backend deviceId of a DEVICE_ALREADY_REGISTERED error, or null for
 * anything else. Decided by HTTP 409 AND the contract `code` AND a valid
 * `deviceId` — never by the message text or the status alone.
 */
export async function readAlreadyRegisteredDeviceId(
  error: unknown,
): Promise<string | null> {
  if (!isApiConflictError(error)) {
    return null;
  }

  const body = (await parseApiErrorBody(error)) as {
    code?: unknown;
    deviceId?: unknown;
  } | null;

  if (body?.code !== DEVICE_ALREADY_REGISTERED_CODE) {
    return null;
  }

  return isValidBackendDeviceId(body.deviceId) ? body.deviceId : null;
}

/**
 * Shared recovery step. Given the error of a request sent with `sentHeaders`,
 * returns the headers for THE single retry — identical to `sentHeaders` except
 * `xDeviceId` (all other headers, incl. X-Device-Android-Id, stay as sent) — after
 * the backend id was persisted. Returns null (caller rethrows the original
 * error, no retry, local id untouched) when the error is not a valid
 * DEVICE_ALREADY_REGISTERED, the id equals the one already sent, or it could not
 * be stored.
 *
 * Callers retry once and let that result/error go straight to their caller:
 * no loop, no new UUID, no OTP restart.
 */
export async function resolveAlreadyRegisteredRetryHeaders(
  error: unknown,
  sentHeaders: DeviceRequestHeaders,
): Promise<DeviceRequestHeaders | null> {
  const backendDeviceId = await readAlreadyRegisteredDeviceId(error);
  if (backendDeviceId === null || backendDeviceId === sentHeaders.xDeviceId) {
    return null;
  }

  if (!(await adoptDeviceId(backendDeviceId))) {
    return null;
  }

  return { ...sentHeaders, xDeviceId: backendDeviceId };
}
