import { DevicePlatform } from '@/api/generated';
import { getAndroidId } from '@/device/androidId';
import { getOrCreateDeviceId } from '@/device/deviceId';
import {
  getDeviceManufacturer,
  getDeviceOsName,
  getDeviceOsVersion,
  getRequiredDeviceModel,
} from '@/device/deviceSystemInfo';
import { getMobileAppVersion } from '@/user/mobileAppVersion';

export type DeviceRequestHeaders = {
  xDeviceId: string;
  xDevicePlatform: DevicePlatform;
  xAppVersion: string;
  xDeviceManufacturer?: string;
  xDeviceModel: string;
  xDeviceOSName?: string;
  xDeviceOSVersion: string;
  xDeviceAndroidId?: string;
};

/**
 * Full device headers for Auth OTP, Preferences PATCH, and recurring-task
 * endpoints. Sends all known metadata; omits unknown optionals (no nulls).
 * No browser headers on mobile. ANDROID always includes model.
 */
export async function getAuthDeviceHeaders(): Promise<DeviceRequestHeaders> {
  const xDeviceId = await getOrCreateDeviceId();
  const manufacturer = getDeviceManufacturer();
  const osName = getDeviceOsName();
  const androidId = await getAndroidId();

  return {
    xDeviceId,
    xDevicePlatform: DevicePlatform.Android,
    xAppVersion: getMobileAppVersion(),
    ...(manufacturer ? { xDeviceManufacturer: manufacturer } : {}),
    xDeviceModel: getRequiredDeviceModel(),
    ...(osName ? { xDeviceOSName: osName } : {}),
    xDeviceOSVersion: getDeviceOsVersion(),
    ...(androidId ? { xDeviceAndroidId: androidId } : {}),
  };
}

/** Same payload as auth — Preferences upserts the device from these headers. */
export async function getPreferencesDeviceHeaders(): Promise<DeviceRequestHeaders> {
  return getAuthDeviceHeaders();
}

/**
 * Recurring-task GET/POST/PATCH/DELETE — same header rules as preferences.
 * Writes may upsert the device; GETs only supply device context for reminders.
 */
export async function getRecurringTaskDeviceHeaders(): Promise<DeviceRequestHeaders> {
  return getAuthDeviceHeaders();
}

/**
 * GET /users/me lookup — id + platform required together by contract.
 * Does not create/update the device.
 */
export async function getCurrentUserDeviceHeaders(): Promise<{
  xDeviceId: string;
  xDevicePlatform: DevicePlatform;
}> {
  const xDeviceId = await getOrCreateDeviceId();
  return {
    xDeviceId,
    xDevicePlatform: DevicePlatform.Android,
  };
}
