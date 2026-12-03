import { DevicePlatform } from '@/api/generated';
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
};

/**
 * Full device headers for Auth OTP and Preferences PATCH.
 * Sends all known metadata; omits unknown optionals (no nulls).
 * ANDROID always includes model (required with device headers).
 */
export async function getAuthDeviceHeaders(): Promise<DeviceRequestHeaders> {
  const xDeviceId = await getOrCreateDeviceId();
  const manufacturer = getDeviceManufacturer();
  const osName = getDeviceOsName();

  return {
    xDeviceId,
    xDevicePlatform: DevicePlatform.Android,
    xAppVersion: getMobileAppVersion(),
    ...(manufacturer ? { xDeviceManufacturer: manufacturer } : {}),
    xDeviceModel: getRequiredDeviceModel(),
    ...(osName ? { xDeviceOSName: osName } : {}),
    xDeviceOSVersion: getDeviceOsVersion(),
  };
}

/** Same payload as auth — Preferences upserts the device from these headers. */
export async function getPreferencesDeviceHeaders(): Promise<DeviceRequestHeaders> {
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
