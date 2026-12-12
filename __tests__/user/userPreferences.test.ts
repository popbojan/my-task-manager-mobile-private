jest.mock('@/api/authClient', () => ({
  authApi: {
    updateUserPreferences: jest.fn(),
  },
}));

jest.mock('@/device/deviceRequestHeaders', () => ({
  getPreferencesDeviceHeaders: jest.fn(),
}));

jest.mock('@/device/deviceId', () => ({
  rotateDeviceId: jest.fn(async () => 'device-2'),
  adoptDeviceId: jest.fn(async () => true),
}));

jest.mock('@/notifications/dailyOpenTasksReminderPrefs', () => ({
  dailyOpenTasksReminderPrefsFromUser: jest.fn(),
  saveDailyOpenTasksReminderPrefs: jest.fn(),
}));

import { QueryClient } from '@tanstack/react-query';
import { authApi } from '@/api/authClient';
import { Language } from '@/api/generated';
import { ResponseError } from '@/api/generated/runtime';
import { adoptDeviceId, rotateDeviceId } from '@/device/deviceId';
import { getPreferencesDeviceHeaders } from '@/device/deviceRequestHeaders';
import { patchUserPreferences } from '@/user/userPreferences';

const updateUserPreferences = authApi.updateUserPreferences as jest.Mock;
const getHeaders = getPreferencesDeviceHeaders as jest.Mock;
const rotateId = rotateDeviceId as jest.Mock;
const adoptId = adoptDeviceId as jest.Mock;

const firstHeaders = {
  xDeviceId: 'device-1',
  xDevicePlatform: 'ANDROID',
  xAppVersion: '1.2.7',
  xDeviceModel: 'Pixel',
  xDeviceOSName: 'Android',
  xDeviceOSVersion: '14',
};

function conflictError(code: string): ResponseError {
  return new ResponseError(
    new Response(JSON.stringify({ code, statusCode: 409 }), {
      status: 409,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
}

function conflictErrorWith(
  code: string,
  extra: Record<string, unknown>,
): ResponseError {
  return new ResponseError(
    new Response(JSON.stringify({ code, statusCode: 409, ...extra }), {
      status: 409,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
}

const preferencesResponse = {
  language: Language.De,
  timezone: 'Europe/Berlin',
  personalIntroSeenAt: null,
  mobileOnboardingSeenAt: null,
  webOnboardingSeenAt: null,
  personalFocusTaskName: null,
  personalFocusMotivation: null,
  device: {
    deviceId: 'device-2',
    platform: 'ANDROID',
    appVersion: '1.2.7',
    manufacturer: null,
    model: 'Pixel',
    osName: 'Android',
    osVersion: '14',
    browserName: null,
    browserVersion: null,
    dailyReviewNotificationEnabled: true,
    dailyReviewNotificationTime: '20:00',
  },
};

describe('patchUserPreferences', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient();
    updateUserPreferences.mockReset();
    rotateId.mockClear();
    adoptId.mockReset();
    adoptId.mockResolvedValue(true);
    getHeaders.mockReset();
    getHeaders
      .mockResolvedValueOnce(firstHeaders)
      .mockResolvedValueOnce({ ...firstHeaders, xDeviceId: 'device-2' });
  });

  it('sends full preferences device headers and no mobileAppVersion body', async () => {
    updateUserPreferences.mockResolvedValue(preferencesResponse);

    await patchUserPreferences(queryClient, 'token', {
      dailyReviewNotificationEnabled: false,
      dailyReviewNotificationTime: '09:00',
    });

    expect(updateUserPreferences).toHaveBeenCalledWith({
      updateUserPreferencesRequest: {
        dailyReviewNotificationEnabled: false,
        dailyReviewNotificationTime: '09:00',
      },
      ...firstHeaders,
    });
    expect(
      updateUserPreferences.mock.calls[0][0].updateUserPreferencesRequest
        .mobileAppVersion,
    ).toBeUndefined();
  });

  it('rotates device id and retries once on DEVICE_PLATFORM_MISMATCH', async () => {
    updateUserPreferences
      .mockRejectedValueOnce(conflictError('DEVICE_PLATFORM_MISMATCH'))
      .mockResolvedValueOnce(preferencesResponse);

    await patchUserPreferences(queryClient, 'token', {
      timezone: 'Europe/Berlin',
    });

    expect(rotateId).toHaveBeenCalledTimes(1);
    expect(updateUserPreferences).toHaveBeenCalledTimes(2);
    expect(updateUserPreferences.mock.calls[1][0].xDeviceId).toBe('device-2');
  });

  describe('DEVICE_ALREADY_REGISTERED (v1.17.20)', () => {
    const patch = { timezone: 'Europe/Berlin' };

    function alreadyRegistered(...args: [] | [unknown]): ResponseError {
      const deviceId = args.length === 0 ? 'backend-id' : args[0];
      return conflictErrorWith('DEVICE_ALREADY_REGISTERED', { deviceId });
    }

    it('adopts the backend id and repeats the same PATCH once', async () => {
      updateUserPreferences
        .mockRejectedValueOnce(alreadyRegistered())
        .mockResolvedValueOnce(preferencesResponse);

      await patchUserPreferences(queryClient, 'token', patch);

      expect(adoptId).toHaveBeenCalledWith('backend-id');
      expect(rotateId).not.toHaveBeenCalled();
      expect(updateUserPreferences).toHaveBeenCalledTimes(2);
      expect(updateUserPreferences.mock.calls[0][0]).toEqual({
        updateUserPreferencesRequest: patch,
        ...firstHeaders,
      });
      expect(updateUserPreferences.mock.calls[1][0]).toEqual({
        updateUserPreferencesRequest: patch,
        ...firstHeaders,
        xDeviceId: 'backend-id',
      });
    });

    it('does not loop on a second conflict', async () => {
      const second = alreadyRegistered('other-id');
      updateUserPreferences
        .mockRejectedValueOnce(alreadyRegistered())
        .mockRejectedValueOnce(second);

      await expect(
        patchUserPreferences(queryClient, 'token', patch),
      ).rejects.toBe(second);

      expect(updateUserPreferences).toHaveBeenCalledTimes(2);
      expect(rotateId).not.toHaveBeenCalled();
    });

    it.each([
      ['missing deviceId', undefined],
      ['identical deviceId', 'device-1'],
    ])('does not retry for %s', async (_label, deviceId) => {
      const error = alreadyRegistered(deviceId);
      updateUserPreferences.mockRejectedValueOnce(error);

      await expect(
        patchUserPreferences(queryClient, 'token', patch),
      ).rejects.toBe(error);

      expect(updateUserPreferences).toHaveBeenCalledTimes(1);
      expect(adoptId).not.toHaveBeenCalled();
    });

    it('does not retry when the backend id cannot be stored', async () => {
      adoptId.mockResolvedValue(false);
      const error = alreadyRegistered();
      updateUserPreferences.mockRejectedValueOnce(error);

      await expect(
        patchUserPreferences(queryClient, 'token', patch),
      ).rejects.toBe(error);

      expect(updateUserPreferences).toHaveBeenCalledTimes(1);
    });
  });
});
