const mockGetTimeZoneId = jest.fn<Promise<string | null>, []>();

jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
  NativeModules: {
    DeviceTimezone: { getTimeZoneId: () => mockGetTimeZoneId() },
  },
}));

describe('deviceTimezone', () => {
  beforeEach(() => {
    jest.resetModules();
    mockGetTimeZoneId.mockReset();
  });

  it('prefers the freshly read system zone over the cached Intl zone', async () => {
    mockGetTimeZoneId.mockResolvedValue('Europe/Berlin');
    const { getDeviceTimezone, refreshDeviceTimezone } = require('@/user/deviceTimezone');

    await expect(refreshDeviceTimezone()).resolves.toBe('Europe/Berlin');
    expect(getDeviceTimezone()).toBe('Europe/Berlin');

    mockGetTimeZoneId.mockResolvedValue('Europe/Moscow');
    await refreshDeviceTimezone();
    expect(getDeviceTimezone()).toBe('Europe/Moscow');
  });

  it('keeps the last good value when the native read fails or is invalid', async () => {
    mockGetTimeZoneId.mockResolvedValueOnce('Europe/Berlin');
    const { getDeviceTimezone, refreshDeviceTimezone } = require('@/user/deviceTimezone');
    await refreshDeviceTimezone();

    mockGetTimeZoneId.mockRejectedValueOnce(new Error('boom'));
    await refreshDeviceTimezone();
    expect(getDeviceTimezone()).toBe('Europe/Berlin');

    mockGetTimeZoneId.mockResolvedValueOnce('Not/AZone');
    await refreshDeviceTimezone();
    expect(getDeviceTimezone()).toBe('Europe/Berlin');
  });

  it('falls back to Intl before any native read', () => {
    const { getDeviceTimezone } = require('@/user/deviceTimezone');
    expect(typeof getDeviceTimezone()).toBe('string');
  });
});
