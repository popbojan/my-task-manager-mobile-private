const HASH = 'b'.repeat(64);

async function headersWith(hash: string | null) {
  jest.resetModules();
  jest.doMock('@/device/androidId', () => ({
    getAndroidId: jest.fn().mockResolvedValue(hash),
  }));
  jest.doMock('@/device/deviceId', () => ({
    getOrCreateDeviceId: jest.fn().mockResolvedValue('device-1'),
  }));
  jest.doMock('@/device/deviceSystemInfo', () => ({
    getDeviceManufacturer: () => 'samsung',
    getDeviceOsName: () => 'Android',
    getDeviceOsVersion: () => '13',
    getRequiredDeviceModel: () => 'SM-G985F',
  }));
  jest.doMock('@/user/mobileAppVersion', () => ({
    getMobileAppVersion: () => '1.4.0',
  }));
  const mod = require('@/device/deviceRequestHeaders') as typeof import('@/device/deviceRequestHeaders');
  return mod;
}

describe('device request headers: X-Device-Android-Id', () => {
  it('sends the hash on auth, preferences and recurring-task headers', async () => {
    const mod = await headersWith(HASH);
    await expect(mod.getAuthDeviceHeaders()).resolves.toMatchObject({
      xDeviceAndroidId: HASH,
    });
    await expect(mod.getPreferencesDeviceHeaders()).resolves.toMatchObject({
      xDeviceAndroidId: HASH,
    });
    await expect(mod.getRecurringTaskDeviceHeaders()).resolves.toMatchObject({
      xDeviceAndroidId: HASH,
    });
  });

  it('omits the header when the hash is unavailable', async () => {
    const mod = await headersWith(null);
    const headers = await mod.getAuthDeviceHeaders();
    expect('xDeviceAndroidId' in headers).toBe(false);
  });

  it('does not add it to the GET /users/me lookup headers', async () => {
    const mod = await headersWith(HASH);
    const headers = await mod.getCurrentUserDeviceHeaders();
    expect('xDeviceAndroidId' in headers).toBe(false);
  });
});

export {};
