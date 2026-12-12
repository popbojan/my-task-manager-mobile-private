export {};

const mockStorage = new Map<string, string>();
let mockFailDeviceIdWrite = false;
const mockReadBlockStore = jest.fn<Promise<string | null>, []>(async () => null);
const mockWriteBlockStore = jest.fn<Promise<boolean>, [string]>(async () => true);

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async (key: string) => mockStorage.get(key) ?? null),
  setItem: jest.fn(async (key: string, value: string) => {
    if (mockFailDeviceIdWrite && key === '@mtm/device-id') {
      throw new Error('disk full');
    }
    mockStorage.set(key, value);
  }),
  removeItem: jest.fn(async (key: string) => {
    mockStorage.delete(key);
  }),
}));

jest.mock('@/device/deviceIdBlockStore', () => ({
  readBlockStoreDeviceId: () => mockReadBlockStore(),
  writeBlockStoreDeviceId: (id: string) => mockWriteBlockStore(id),
}));

type HeaderBag = Record<string, string>;

const sentHeaders: HeaderBag = {
  xDeviceId: 'sent-device-id',
  xDevicePlatform: 'ANDROID',
  xAppVersion: '1.3.9',
  xDeviceModel: 'Pixel',
  xDeviceOSVersion: '14',
  // Not part of the type yet — must travel through the retry untouched.
  xDeviceAndroidId: 'a'.repeat(64),
};

function apiError(body: unknown, status = 409, raw: string | null = null): unknown {
  // Resolve lazily: load() resets the module registry, so the class must come
  // from the same registry as the module under test (instanceof).
  const { ResponseError } = require('@/api/generated/runtime');
  return new ResponseError(
    new Response(raw ?? JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
}

function alreadyRegistered(deviceId: unknown): unknown {
  return apiError({
    statusCode: 409,
    error: 'Conflict',
    message: 'x',
    code: 'DEVICE_ALREADY_REGISTERED',
    deviceId,
  });
}

function load() {
  jest.resetModules();
  return {
    recovery: require('@/device/deviceAlreadyRegistered') as {
      resolveAlreadyRegisteredRetryHeaders: (
        error: unknown,
        headers: HeaderBag,
      ) => Promise<HeaderBag | null>;
    },
    deviceId: require('@/device/deviceId') as {
      getOrCreateDeviceId: () => Promise<string>;
    },
  };
}

describe('resolveAlreadyRegisteredRetryHeaders', () => {
  beforeEach(() => {
    mockStorage.clear();
    mockFailDeviceIdWrite = false;
    mockReadBlockStore.mockClear();
    mockWriteBlockStore.mockClear();
  });

  it('adopts the backend id and only replaces X-Device-Id for the single retry', async () => {
    const { recovery } = load();

    const retry = await recovery.resolveAlreadyRegisteredRetryHeaders(
      alreadyRegistered('backend-device-id'),
      sentHeaders,
    );

    expect(retry).toEqual({ ...sentHeaders, xDeviceId: 'backend-device-id' });
    // The Android hash is not the device id and stays exactly as sent.
    expect(retry?.xDeviceAndroidId).toBe(sentHeaders.xDeviceAndroidId);
  });

  it('persists the backend id so later requests (and restarts) use it', async () => {
    const first = load();
    await first.deviceId.getOrCreateDeviceId();

    await first.recovery.resolveAlreadyRegisteredRetryHeaders(
      alreadyRegistered('backend-device-id'),
      sentHeaders,
    );

    expect(mockStorage.get('@mtm/device-id')).toBe('backend-device-id');
    await expect(first.deviceId.getOrCreateDeviceId()).resolves.toBe(
      'backend-device-id',
    );
    expect(mockWriteBlockStore).toHaveBeenCalledWith('backend-device-id');
    // Local alarms may be missing for the adopted (pre-existing) device.
    expect(mockStorage.get('@mtm/reminder-reconcile-pending')).toBe(
      'restored:backend-device-id',
    );

    // Fresh process: reads the persisted id, does not create a new UUID.
    const second = load();
    await expect(second.deviceId.getOrCreateDeviceId()).resolves.toBe(
      'backend-device-id',
    );
  });

  it('does not retry nor change the local id when the id cannot be stored', async () => {
    const { recovery, deviceId } = load();
    await deviceId.getOrCreateDeviceId();
    const before = mockStorage.get('@mtm/device-id');
    mockFailDeviceIdWrite = true;

    await expect(
      recovery.resolveAlreadyRegisteredRetryHeaders(
        alreadyRegistered('backend-device-id'),
        sentHeaders,
      ),
    ).resolves.toBeNull();

    expect(mockStorage.get('@mtm/device-id')).toBe(before);
    await expect(deviceId.getOrCreateDeviceId()).resolves.toBe(before);
  });

  it.each([
    ['missing deviceId', undefined],
    ['null deviceId', null],
    ['empty deviceId', ''],
    ['non-string deviceId', 12345],
    ['deviceId with spaces', 'bad id'],
    ['deviceId with surrounding whitespace', ' backend '],
    ['deviceId with control characters', 'bad\nid'],
    ['deviceId identical to the one sent', 'sent-device-id'],
  ])('does not retry for %s', async (_label, deviceId) => {
    const { recovery } = load();

    await expect(
      recovery.resolveAlreadyRegisteredRetryHeaders(
        alreadyRegistered(deviceId),
        sentHeaders,
      ),
    ).resolves.toBeNull();

    expect(mockStorage.has('@mtm/device-id')).toBe(false);
  });

  it('ignores other API errors, even other 409 codes that carry a deviceId', async () => {
    const { recovery } = load();
    const cases: unknown[] = [
      apiError({ code: 'DEVICE_PLATFORM_MISMATCH', deviceId: 'backend-id' }),
      apiError({ code: 'DEVICE_MODEL_MISMATCH', deviceId: 'backend-id' }),
      apiError({ code: 'DAILY_RESET_REQUIRED', deviceId: 'backend-id' }),
      // Right code, wrong status: never decide on the code alone.
      apiError({ code: 'DEVICE_ALREADY_REGISTERED', deviceId: 'backend-id' }, 400),
      apiError({ code: 'DEVICE_ALREADY_REGISTERED', deviceId: 'backend-id' }, 500),
      // Right status, message text only — no contract code.
      apiError({ message: 'Device already registered', deviceId: 'backend-id' }),
      apiError(null, 409, 'not json'),
      new Error('network down'),
    ];

    for (const error of cases) {
      await expect(
        recovery.resolveAlreadyRegisteredRetryHeaders(error, sentHeaders),
      ).resolves.toBeNull();
    }
    expect(mockStorage.has('@mtm/device-id')).toBe(false);
  });
});
