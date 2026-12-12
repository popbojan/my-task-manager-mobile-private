import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  readBlockStoreDeviceId,
  writeBlockStoreDeviceId,
} from '@/device/deviceIdBlockStore';
import { markPendingReminderReconcile } from '@/device/pendingReminderReconcile';
import { logMonitoringEvent } from '@/monitoring/appMonitoring';

const STORAGE_KEY = '@mtm/device-id';

type DeviceIdReason =
  | 'first_launch'
  | 'storage_read_error'
  | 'restored_from_block_store'
  | 'conflict_rotation'
  | 'adopted_from_backend';

let cachedDeviceId: string | null = null;
let loadInFlight: Promise<string> | null = null;
let mirroredDeviceId: string | null = null;

type StoredRead =
  | { status: 'found'; id: string }
  | { status: 'missing' }
  | { status: 'error' };

function createDeviceId(): string {
  const cryptoObj = globalThis.crypto as
    | { randomUUID?: () => string }
    | undefined;
  if (typeof cryptoObj?.randomUUID === 'function') {
    return cryptoObj.randomUUID();
  }

  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, char => {
    const random = (Math.random() * 16) | 0;
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

/** A read FAILURE is not the same as "no id" — never replace a stored id on failure. */
async function readStoredDeviceId(): Promise<StoredRead> {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    const trimmed = stored?.trim();
    return trimmed ? { status: 'found', id: trimmed } : { status: 'missing' };
  } catch {
    return { status: 'error' };
  }
}

async function persistDeviceId(deviceId: string): Promise<boolean> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, deviceId);
    return true;
  } catch {
    return false;
  }
}

/** Keep Block Store in sync so a reinstall can restore the same id (once per id). */
function mirrorToBlockStore(deviceId: string): void {
  if (mirroredDeviceId === deviceId) {
    return;
  }

  mirroredDeviceId = deviceId;
  void writeBlockStoreDeviceId(deviceId).then(ok => {
    if (!ok && mirroredDeviceId === deviceId) {
      mirroredDeviceId = null;
    }
  });
}

function trackDeviceIdSource(reason: DeviceIdReason): void {
  void logMonitoringEvent('device_id_resolved', { reason });
}

/**
 * Installation id.
 *
 * Order: memory → AsyncStorage → Google Block Store → new UUID.
 * - Survives app updates and logout (AsyncStorage).
 * - Survives uninstall/reinstall on the same device (Block Store, Google Backup on).
 * - A transient AsyncStorage read error never overwrites the stored id.
 */
export async function getOrCreateDeviceId(): Promise<string> {
  if (cachedDeviceId) {
    return cachedDeviceId;
  }

  if (loadInFlight) {
    return loadInFlight;
  }

  loadInFlight = (async () => {
    const local = await readStoredDeviceId();
    if (local.status === 'found') {
      cachedDeviceId = local.id;
      mirrorToBlockStore(local.id);
      return local.id;
    }

    const restored = await readBlockStoreDeviceId();
    if (restored) {
      cachedDeviceId = restored;
      mirroredDeviceId = restored;
      await persistDeviceId(restored);
      if (local.status === 'missing') {
        await markPendingReminderReconcile('restored', restored);
      }
      trackDeviceIdSource('restored_from_block_store');
      return restored;
    }

    const next = createDeviceId();
    cachedDeviceId = next;
    if (local.status === 'missing') {
      // Only persist when we KNOW nothing was stored. After a read error the
      // old id may still exist — keep this one in memory for the session.
      await persistDeviceId(next);
      await markPendingReminderReconcile('new_id', next);
    }
    mirrorToBlockStore(next);
    trackDeviceIdSource(
      local.status === 'error' ? 'storage_read_error' : 'first_launch',
    );
    return next;
  })().finally(() => {
    loadInFlight = null;
  });

  return loadInFlight;
}

/**
 * Replace the installation id (e.g. after DEVICE_*_MISMATCH 409).
 * Persists the new value everywhere so a later restore does not bring back the old one.
 */
export async function rotateDeviceId(): Promise<string> {
  const next = createDeviceId();
  cachedDeviceId = next;
  loadInFlight = null;
  mirroredDeviceId = next;

  await persistDeviceId(next);
  await writeBlockStoreDeviceId(next);
  // Old local alarms belong to the previous id — adopt or drop them (background).
  await markPendingReminderReconcile('new_id', next);
  trackDeviceIdSource('conflict_rotation');
  return next;
}

/**
 * Adopt the durable device id the backend returned with
 * DEVICE_ALREADY_REGISTERED (this installation is already registered under it).
 *
 * Persists first: when the id cannot be stored, NOTHING changes and `false` is
 * returned so the caller must not retry with it. On success the in-memory
 * cache is updated, so every later request uses the backend id. The id is the
 * pre-existing device, so its server-side reminders are valid but local alarms
 * may be missing → schedule the same background reconcile as a restore.
 */
export async function adoptDeviceId(deviceId: string): Promise<boolean> {
  if (cachedDeviceId === deviceId) {
    return true;
  }

  if (!(await persistDeviceId(deviceId))) {
    return false;
  }

  cachedDeviceId = deviceId;
  loadInFlight = null;
  mirrorToBlockStore(deviceId);
  await markPendingReminderReconcile('restored', deviceId);
  trackDeviceIdSource('adopted_from_backend');
  return true;
}
