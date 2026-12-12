const HASH = 'a'.repeat(64);

function loadWith(native: unknown, os: 'android' | 'ios' = 'android') {
  jest.resetModules();
  jest.doMock('react-native', () => ({
    Platform: { OS: os },
    NativeModules: native === undefined ? {} : { DeviceAndroidId: native },
  }));
  return require('@/device/androidId') as typeof import('@/device/androidId');
}

describe('getAndroidId', () => {
  it('returns the native hash', async () => {
    const getAndroidId = jest.fn().mockResolvedValue(HASH);
    const mod = loadWith({ getAndroidId });
    await expect(mod.getAndroidId()).resolves.toBe(HASH);
  });

  it('caches the result', async () => {
    const getAndroidId = jest.fn().mockResolvedValue(HASH);
    const mod = loadWith({ getAndroidId });
    await mod.getAndroidId();
    await mod.getAndroidId();
    expect(getAndroidId).toHaveBeenCalledTimes(1);
  });

  it('normalizes upper case hex', async () => {
    const mod = loadWith({
      getAndroidId: jest.fn().mockResolvedValue(HASH.toUpperCase()),
    });
    await expect(mod.getAndroidId()).resolves.toBe(HASH);
  });

  it.each([null, '', 'abc', 'g'.repeat(64), 'a'.repeat(63)])(
    'returns null for unusable native value %p',
    async value => {
      const mod = loadWith({
        getAndroidId: jest.fn().mockResolvedValue(value),
      });
      await expect(mod.getAndroidId()).resolves.toBeNull();
    },
  );

  it('returns null when the native call fails', async () => {
    const mod = loadWith({
      getAndroidId: jest.fn().mockRejectedValue(new Error('boom')),
    });
    await expect(mod.getAndroidId()).resolves.toBeNull();
  });

  it('returns null when the native module is missing', async () => {
    const mod = loadWith(undefined);
    await expect(mod.getAndroidId()).resolves.toBeNull();
  });

  it('returns null on non-Android platforms', async () => {
    const getAndroidId = jest.fn().mockResolvedValue(HASH);
    const mod = loadWith({ getAndroidId }, 'ios');
    await expect(mod.getAndroidId()).resolves.toBeNull();
    expect(getAndroidId).not.toHaveBeenCalled();
  });
});

export {};
