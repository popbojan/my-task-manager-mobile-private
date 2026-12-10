import { NativeModules, Platform } from 'react-native';

type DeviceTimezoneNative = {
  getTimeZoneId(): Promise<string | null>;
};

/**
 * Last timezone read from the Android system. Hermes caches the local zone, so
 * `Intl` alone can stay on the old zone after the user changed it in settings.
 */
let systemTimezone: string | null = null;

function intlTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return '';
  }
}

function isUsableTimezone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

function nativeModule(): DeviceTimezoneNative | null {
  if (Platform.OS !== 'android') {
    return null;
  }
  return (NativeModules.DeviceTimezone as DeviceTimezoneNative | undefined) ?? null;
}

/** Sync read — fresh after `refreshDeviceTimezone()`, otherwise falls back to Intl. */
export function getDeviceTimezone(): string {
  return systemTimezone ?? intlTimezone();
}

/**
 * Re-read the real system timezone (native). Cheap and best effort — call on
 * start and whenever the app returns to the foreground, before comparing with
 * the stored user timezone.
 */
export async function refreshDeviceTimezone(): Promise<string> {
  const native = nativeModule();
  if (native) {
    try {
      const id = (await native.getTimeZoneId())?.trim();
      if (id && isUsableTimezone(id)) {
        systemTimezone = id;
      }
    } catch {
      // keep previous value / Intl fallback
    }
  }
  return getDeviceTimezone();
}
