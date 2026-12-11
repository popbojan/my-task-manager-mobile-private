jest.mock('@/api/authClient', () => ({
  authApi: {
    getCurrentUser: jest.fn(),
    updateUserPreferences: jest.fn(),
  },
}));

const fullDeviceHeaders = {
  xDeviceId: 'device-1',
  xDevicePlatform: 'ANDROID',
  xAppVersion: '1.2.7',
  xDeviceManufacturer: 'Google',
  xDeviceModel: 'Pixel',
  xDeviceOSName: 'Android',
  xDeviceOSVersion: '14',
};

jest.mock('@/device/deviceRequestHeaders', () => ({
  getCurrentUserDeviceHeaders: jest.fn(async () => ({
    xDeviceId: 'device-1',
    xDevicePlatform: 'ANDROID',
  })),
  getPreferencesDeviceHeaders: jest.fn(async () => fullDeviceHeaders),
  getAuthDeviceHeaders: jest.fn(async () => fullDeviceHeaders),
}));

jest.mock('@/device/deviceId', () => ({
  rotateDeviceId: jest.fn(async () => 'device-2'),
}));

jest.mock('@/device/deviceSystemInfo', () => ({
  getDeviceOsVersion: jest.fn(() => '14'),
  getDeviceManufacturer: jest.fn(() => 'Google'),
  getDeviceModel: jest.fn(() => 'Pixel'),
  getDeviceOsName: jest.fn(() => 'Android'),
  getRequiredDeviceModel: jest.fn(() => 'Pixel'),
}));

jest.mock('@/user/deviceTimezone', () => ({
  getDeviceTimezone: jest.fn(() => 'Pacific/Auckland'),
  refreshDeviceTimezone: jest.fn(async () => 'Pacific/Auckland'),
}));

jest.mock('@/user/mobileAppVersion', () => ({
  getMobileAppVersion: jest.fn(() => '1.2.7'),
}));

jest.mock('@/notifications/dailyOpenTasksReminderPrefs', () => ({
  dailyOpenTasksReminderPrefsFromUser: jest.fn(user => ({
    enabled: user.device?.dailyReviewNotificationEnabled === true,
    notificationTime: user.device?.dailyReviewNotificationTime ?? '20:00',
  })),
  saveDailyOpenTasksReminderPrefs: jest.fn(async prefs => prefs),
}));

import { QueryClient } from '@tanstack/react-query';
import { authApi } from '@/api/authClient';
import { Language, type User, type UserDevice } from '@/api/generated';
import {
  loadCurrentUserWithTimezoneSync,
  syncDevicePreferencesIfNeeded,
} from '@/user/currentUserQuery';
import { getDeviceTimezone } from '@/user/deviceTimezone';

const getCurrentUser = authApi.getCurrentUser as jest.Mock;
const updateUserPreferences = authApi.updateUserPreferences as jest.Mock;

const baseDevice: UserDevice = {
  deviceId: 'device-1',
  platform: 'ANDROID',
  androidId: null,
  appVersion: '1.2.7',
  manufacturer: 'Google',
  model: 'Pixel',
  osName: 'Android',
  osVersion: '14',
  browserName: null,
  browserVersion: null,
  dailyReviewNotificationEnabled: true,
  dailyReviewNotificationTime: '20:00',
};

const baseUser: User = {
  id: 'user-1',
  email: 'user@example.com',
  language: Language.De,
  timezone: 'Pacific/Pago_Pago',
  personalIntroSeenAt: null,
  mobileOnboardingSeenAt: null,
  webOnboardingSeenAt: null,
  personalFocusTaskName: null,
  personalFocusMotivation: null,
  device: baseDevice,
};

describe('loadCurrentUserWithTimezoneSync', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient();
    getCurrentUser.mockReset();
    updateUserPreferences.mockReset();
  });

  it('loads with device headers and patches timezone when it changed', async () => {
    getCurrentUser.mockResolvedValue(baseUser);
    updateUserPreferences.mockResolvedValue({
      language: Language.De,
      timezone: 'Pacific/Auckland',
      personalIntroSeenAt: null,
      mobileOnboardingSeenAt: null,
      webOnboardingSeenAt: null,
      personalFocusTaskName: null,
      personalFocusMotivation: null,
      device: baseDevice,
    });
    const invalidateQueries = jest.spyOn(queryClient, 'invalidateQueries');

    const user = await loadCurrentUserWithTimezoneSync(queryClient, 'token');

    expect(getCurrentUser).toHaveBeenCalledWith({
      xDeviceId: 'device-1',
      xDevicePlatform: 'ANDROID',
    });
    expect(updateUserPreferences).toHaveBeenCalledWith({
      updateUserPreferencesRequest: {
        timezone: 'Pacific/Auckland',
      },
      ...fullDeviceHeaders,
    });
    expect(user.timezone).toBe('Pacific/Auckland');
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['history'] });
  });

  it('syncs appVersion even on downgrade when device is present', async () => {
    getCurrentUser.mockResolvedValue({
      ...baseUser,
      timezone: 'Pacific/Auckland',
      device: {
        ...baseDevice,
        appVersion: '1.3.0',
      },
    });
    updateUserPreferences.mockResolvedValue({
      language: Language.De,
      timezone: 'Pacific/Auckland',
      personalIntroSeenAt: null,
      mobileOnboardingSeenAt: null,
      webOnboardingSeenAt: null,
      personalFocusTaskName: null,
      personalFocusMotivation: null,
      device: {
        ...baseDevice,
        appVersion: '1.2.7',
      },
    });

    await loadCurrentUserWithTimezoneSync(queryClient, 'token');

    expect(updateUserPreferences).toHaveBeenCalledWith({
      updateUserPreferencesRequest: {
        timezone: 'Pacific/Auckland',
      },
      ...fullDeviceHeaders,
    });
  });

  it('PATCHes to register device versions when device is null', async () => {
    getCurrentUser.mockResolvedValue({
      ...baseUser,
      timezone: 'Pacific/Auckland',
      device: null,
    });
    updateUserPreferences.mockResolvedValue({
      language: Language.De,
      timezone: 'Pacific/Auckland',
      personalIntroSeenAt: null,
      mobileOnboardingSeenAt: null,
      webOnboardingSeenAt: null,
      personalFocusTaskName: null,
      personalFocusMotivation: null,
      device: baseDevice,
    });

    const user = await loadCurrentUserWithTimezoneSync(queryClient, 'token');

    expect(updateUserPreferences).toHaveBeenCalled();
    expect(user.device?.deviceId).toBe('device-1');
  });

  it('patches with timezone body when only OS version changed', async () => {
    getCurrentUser.mockResolvedValue({
      ...baseUser,
      timezone: 'Pacific/Auckland',
      device: {
        ...baseDevice,
        osVersion: '13',
      },
    });
    updateUserPreferences.mockResolvedValue({
      language: Language.De,
      timezone: 'Pacific/Auckland',
      personalIntroSeenAt: null,
      mobileOnboardingSeenAt: null,
      webOnboardingSeenAt: null,
      personalFocusTaskName: null,
      personalFocusMotivation: null,
      device: baseDevice,
    });

    await loadCurrentUserWithTimezoneSync(queryClient, 'token');

    expect(updateUserPreferences).toHaveBeenCalledWith({
      updateUserPreferencesRequest: {
        timezone: 'Pacific/Auckland',
      },
      ...fullDeviceHeaders,
    });
  });

  it('does not PATCH when timezone and device versions already match', async () => {
    getCurrentUser.mockResolvedValue({
      ...baseUser,
      timezone: 'Pacific/Auckland',
    });

    await loadCurrentUserWithTimezoneSync(queryClient, 'token');

    expect(updateUserPreferences).not.toHaveBeenCalled();
  });

  it('does not drop a newer device timezone while an older sync is in flight', async () => {
    const preferences = (timezone: string) => ({
      language: Language.De,
      timezone,
      personalIntroSeenAt: null,
      mobileOnboardingSeenAt: null,
      webOnboardingSeenAt: null,
      personalFocusTaskName: null,
      personalFocusMotivation: null,
      device: baseDevice,
    });

    let releaseFirst: (value: unknown) => void = () => undefined;
    updateUserPreferences
      .mockImplementationOnce(
        () =>
          new Promise(resolve => {
            releaseFirst = resolve;
          }),
      )
      .mockResolvedValueOnce(preferences('Europe/Berlin'));

    const device = getDeviceTimezone as jest.Mock;
    device.mockReturnValue('Pacific/Auckland');
    const first = syncDevicePreferencesIfNeeded(queryClient, 'token', baseUser);

    // User flips the phone zone again while the first PATCH is still running.
    await Promise.resolve();
    device.mockReturnValue('Europe/Berlin');
    const second = syncDevicePreferencesIfNeeded(queryClient, 'token', baseUser);

    releaseFirst(preferences('Pacific/Auckland'));
    await first;
    const result = await second;

    expect(updateUserPreferences).toHaveBeenCalledTimes(2);
    expect(updateUserPreferences).toHaveBeenLastCalledWith({
      updateUserPreferencesRequest: { timezone: 'Europe/Berlin' },
      ...fullDeviceHeaders,
    });
    expect(result.timezone).toBe('Europe/Berlin');
    device.mockReturnValue('Pacific/Auckland');
  });
});
