const mockReadBlockStore = jest.fn<Promise<string | null>, []>();
const mockWriteBlockStore = jest.fn<Promise<boolean>, [string]>();

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(async () => undefined),
  removeItem: jest.fn(async () => undefined),
}));

jest.mock('@/device/deviceIdBlockStore', () => ({
  readBlockStoreDeviceId: () => mockReadBlockStore(),
  writeBlockStoreDeviceId: (id: string) => mockWriteBlockStore(id),
}));

type StorageMock = {
  getItem: jest.Mock;
  setItem: jest.Mock;
  removeItem: jest.Mock;
};

function loadStorage(): StorageMock {
  return require('@react-native-async-storage/async-storage') as StorageMock;
}

function loadDeviceId() {
  return require('@/device/deviceId') as {
    getOrCreateDeviceId: () => Promise<string>;
    rotateDeviceId: () => Promise<string>;
    wasDeviceIdRecoveredFromBlockStore: () => Promise<boolean>;
    clearDeviceIdRecoveredFlag: () => Promise<void>;
  };
}

describe('getOrCreateDeviceId', () => {
  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    mockReadBlockStore.mockResolvedValue(null);
    mockWriteBlockStore.mockResolvedValue(true);
  });

  it('returns a stored id without creating a new one', async () => {
    const AsyncStorage = loadStorage();
    AsyncStorage.getItem.mockResolvedValue('stored-device-id');
    const { getOrCreateDeviceId } = loadDeviceId();

    await expect(getOrCreateDeviceId()).resolves.toBe('stored-device-id');
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
  });

  it('mirrors an existing id into Block Store so a reinstall can restore it', async () => {
    const AsyncStorage = loadStorage();
    AsyncStorage.getItem.mockResolvedValue('stored-device-id');
    const { getOrCreateDeviceId } = loadDeviceId();

    await getOrCreateDeviceId();
    await getOrCreateDeviceId();

    expect(mockWriteBlockStore).toHaveBeenCalledTimes(1);
    expect(mockWriteBlockStore).toHaveBeenCalledWith('stored-device-id');
  });

  it('creates and persists a new id when nothing is stored anywhere', async () => {
    const AsyncStorage = loadStorage();
    AsyncStorage.getItem.mockResolvedValue(null);
    const { getOrCreateDeviceId, wasDeviceIdRecoveredFromBlockStore } =
      loadDeviceId();

    const first = await getOrCreateDeviceId();
    const second = await getOrCreateDeviceId();

    expect(first).toEqual(expect.any(String));
    expect(first.length).toBeGreaterThan(8);
    expect(second).toBe(first);
    expect(AsyncStorage.setItem).toHaveBeenCalledWith('@mtm/device-id', first);
    expect(mockWriteBlockStore).toHaveBeenCalledWith(first);
    AsyncStorage.getItem.mockResolvedValue(null);
    await expect(wasDeviceIdRecoveredFromBlockStore()).resolves.toBe(false);
  });

  it('restores the previous id from Block Store after a reinstall', async () => {
    const AsyncStorage = loadStorage();
    AsyncStorage.getItem.mockResolvedValue(null);
    mockReadBlockStore.mockResolvedValue('old-install-id');
    const { getOrCreateDeviceId } = loadDeviceId();

    await expect(getOrCreateDeviceId()).resolves.toBe('old-install-id');
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      '@mtm/device-id',
      'old-install-id',
    );
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      '@mtm/device-id-recovered',
      '1',
    );
  });

  it('never overwrites the stored id when AsyncStorage read fails', async () => {
    const AsyncStorage = loadStorage();
    AsyncStorage.getItem.mockRejectedValue(new Error('storage busy'));
    const { getOrCreateDeviceId } = loadDeviceId();

    const id = await getOrCreateDeviceId();

    expect(id).toEqual(expect.any(String));
    expect(AsyncStorage.setItem).not.toHaveBeenCalledWith(
      '@mtm/device-id',
      expect.anything(),
    );
  });

  it('prefers the Block Store id over a fresh UUID when the local read fails', async () => {
    const AsyncStorage = loadStorage();
    AsyncStorage.getItem.mockRejectedValue(new Error('storage busy'));
    mockReadBlockStore.mockResolvedValue('block-store-id');
    const { getOrCreateDeviceId } = loadDeviceId();

    await expect(getOrCreateDeviceId()).resolves.toBe('block-store-id');
    expect(AsyncStorage.setItem).not.toHaveBeenCalledWith(
      '@mtm/device-id-recovered',
      '1',
    );
  });

  it('rotateDeviceId replaces the id in AsyncStorage and Block Store', async () => {
    const AsyncStorage = loadStorage();
    AsyncStorage.getItem.mockResolvedValue('old-id');
    const { getOrCreateDeviceId, rotateDeviceId } = loadDeviceId();

    await expect(getOrCreateDeviceId()).resolves.toBe('old-id');
    const rotated = await rotateDeviceId();

    expect(rotated).not.toBe('old-id');
    expect(AsyncStorage.setItem).toHaveBeenCalledWith('@mtm/device-id', rotated);
    expect(mockWriteBlockStore).toHaveBeenLastCalledWith(rotated);
    expect(AsyncStorage.removeItem).toHaveBeenCalledWith(
      '@mtm/device-id-recovered',
    );
    await expect(getOrCreateDeviceId()).resolves.toBe(rotated);
  });
});
