import { NativeModules, Platform } from 'react-native';

const BLOCK_STORE_DEVICE_ID_KEY = 'mtm_device_id';

type DeviceBlockStoreNative = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<boolean>;
};

function nativeBlockStore(): DeviceBlockStoreNative | null {
  if (Platform.OS !== 'android') {
    return null;
  }

  const module = NativeModules.DeviceBlockStore as
    | DeviceBlockStoreNative
    | undefined;
  return module ?? null;
}

/**
 * Installation id kept in Google Block Store (survives uninstall/reinstall on
 * the same device while Google Backup is on). Best effort — never throws.
 */
export async function readBlockStoreDeviceId(): Promise<string | null> {
  const store = nativeBlockStore();
  if (!store) {
    return null;
  }

  try {
    const value = await store.getItem(BLOCK_STORE_DEVICE_ID_KEY);
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
  } catch {
    return null;
  }
}

/** Best effort — Play services may be missing or Backup disabled. */
export async function writeBlockStoreDeviceId(deviceId: string): Promise<boolean> {
  const store = nativeBlockStore();
  if (!store) {
    return false;
  }

  try {
    return (await store.setItem(BLOCK_STORE_DEVICE_ID_KEY, deviceId)) === true;
  } catch {
    return false;
  }
}
