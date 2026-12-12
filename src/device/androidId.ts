import { NativeModules, Platform } from 'react-native';

type DeviceAndroidIdNative = {
  getAndroidId(): Promise<string | null>;
};

const SHA256_HEX = /^[0-9a-f]{64}$/;

/** Hash is stable for the app's lifetime; cache the result (incl. "unavailable"). */
let cached: Promise<string | null> | null = null;

function nativeModule(): DeviceAndroidIdNative | null {
  if (Platform.OS !== 'android') {
    return null;
  }
  return (
    (NativeModules.DeviceAndroidId as DeviceAndroidIdNative | undefined) ?? null
  );
}

async function readHash(): Promise<string | null> {
  const native = nativeModule();
  if (!native) {
    return null;
  }
  try {
    const value = (await native.getAndroidId())?.trim().toLowerCase();
    return value && SHA256_HEX.test(value) ? value : null;
  } catch {
    return null;
  }
}

/**
 * SHA-256 (64-char lowercase hex) of the Android ID for `X-Device-Android-Id`.
 * The hashing happens natively — the raw Android ID never reaches JS.
 * Resolves to null when unavailable (header is then simply omitted).
 */
export function getAndroidId(): Promise<string | null> {
  if (!cached) {
    cached = readHash();
  }
  return cached;
}

/** Test helper. */
export function resetAndroidIdCache(): void {
  cached = null;
}
