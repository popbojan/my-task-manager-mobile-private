jest.mock('@/api/authClient', () => ({
  authApi: {
    requestOtp: jest.fn(),
    loginWithOtp: jest.fn(),
  },
  authRequestInit: { credentials: 'include' },
}));

jest.mock('@/device/deviceRequestHeaders', () => ({
  getAuthDeviceHeaders: jest.fn(),
}));

jest.mock('@/device/deviceId', () => ({
  rotateDeviceId: jest.fn(async () => 'new-device-id'),
  adoptDeviceId: jest.fn(async () => true),
}));

import { authApi } from '@/api/authClient';
import { Language } from '@/api/generated';
import { ResponseError } from '@/api/generated/runtime';
import {
  loginWithOtpWithDeviceConflictRetry,
  requestOtpWithDeviceConflictRetry,
} from '@/device/authDeviceConflictRetry';
import { adoptDeviceId, rotateDeviceId } from '@/device/deviceId';
import { getAuthDeviceHeaders } from '@/device/deviceRequestHeaders';

const requestOtp = authApi.requestOtp as jest.Mock;
const loginWithOtp = authApi.loginWithOtp as jest.Mock;
const getHeaders = getAuthDeviceHeaders as jest.Mock;
const rotateId = rotateDeviceId as jest.Mock;
const adoptId = adoptDeviceId as jest.Mock;

function conflictError(code: string, extra: Record<string, unknown> = {}): ResponseError {
  return new ResponseError(
    new Response(JSON.stringify({ code, statusCode: 409, ...extra }), {
      status: 409,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
}

function alreadyRegistered(...args: [] | [unknown]): ResponseError {
  const deviceId = args.length === 0 ? 'existing-device-id' : args[0];
  return conflictError('DEVICE_ALREADY_REGISTERED', { deviceId });
}

const otpInput = { email: 'a@b.c', language: Language.En };
const loginInput = { email: 'a@b.c', otp: '123456', language: Language.En };

const baseHeaders = {
  xDeviceId: 'old-device-id',
  xDevicePlatform: 'ANDROID',
  xAppVersion: '1.3.4',
  xDeviceModel: 'Pixel',
  xDeviceOSName: 'Android',
  xDeviceOSVersion: '14',
};

describe('authDeviceConflictRetry', () => {
  beforeEach(() => {
    requestOtp.mockReset();
    loginWithOtp.mockReset();
    getHeaders.mockReset();
    rotateId.mockClear();
    adoptId.mockReset();
    adoptId.mockResolvedValue(true);
    getHeaders
      .mockResolvedValueOnce(baseHeaders)
      .mockResolvedValueOnce({ ...baseHeaders, xDeviceId: 'new-device-id' });
  });

  it('returns on first success without rotating', async () => {
    requestOtp.mockResolvedValue({ ok: true });

    await requestOtpWithDeviceConflictRetry({
      email: 'a@b.c',
      language: Language.En,
    });

    expect(requestOtp).toHaveBeenCalledTimes(1);
    expect(rotateId).not.toHaveBeenCalled();
    expect(adoptId).not.toHaveBeenCalled();
  });

  it('rotates device id and retries once on DEVICE_PLATFORM_MISMATCH', async () => {
    requestOtp
      .mockRejectedValueOnce(conflictError('DEVICE_PLATFORM_MISMATCH'))
      .mockResolvedValueOnce({ ok: true });

    await requestOtpWithDeviceConflictRetry({
      email: 'a@b.c',
      language: Language.En,
    });

    expect(rotateId).toHaveBeenCalledTimes(1);
    expect(requestOtp).toHaveBeenCalledTimes(2);
    expect(requestOtp.mock.calls[1][0].xDeviceId).toBe('new-device-id');
  });

  it('rotates device id and retries once on DEVICE_MODEL_MISMATCH for login', async () => {
    loginWithOtp
      .mockRejectedValueOnce(conflictError('DEVICE_MODEL_MISMATCH'))
      .mockResolvedValueOnce({ accessToken: 'token' });

    const result = await loginWithOtpWithDeviceConflictRetry({
      email: 'a@b.c',
      otp: '123456',
      language: Language.En,
    });

    expect(result.accessToken).toBe('token');
    expect(rotateId).toHaveBeenCalledTimes(1);
    expect(loginWithOtp).toHaveBeenCalledTimes(2);
  });

  it('does not retry on unrelated 409', async () => {
    requestOtp.mockRejectedValueOnce(conflictError('DAILY_RESET_REQUIRED'));

    await expect(
      requestOtpWithDeviceConflictRetry({
        email: 'a@b.c',
        language: Language.En,
      }),
    ).rejects.toBeInstanceOf(ResponseError);

    expect(rotateId).not.toHaveBeenCalled();
    expect(requestOtp).toHaveBeenCalledTimes(1);
  });

  describe('DEVICE_ALREADY_REGISTERED (v1.17.20)', () => {
    it('request-otp: adopts the backend id and repeats the request once, only X-Device-Id changed', async () => {
      requestOtp
        .mockRejectedValueOnce(alreadyRegistered())
        .mockResolvedValueOnce({ ok: true });

      await expect(requestOtpWithDeviceConflictRetry(otpInput)).resolves.toEqual({
        ok: true,
      });

      expect(adoptId).toHaveBeenCalledTimes(1);
      expect(adoptId).toHaveBeenCalledWith('existing-device-id');
      expect(rotateId).not.toHaveBeenCalled();
      expect(requestOtp).toHaveBeenCalledTimes(2);
      expect(requestOtp.mock.calls[0][0]).toEqual({
        oTPRequest: otpInput,
        ...baseHeaders,
      });
      expect(requestOtp.mock.calls[1][0]).toEqual({
        oTPRequest: otpInput,
        ...baseHeaders,
        xDeviceId: 'existing-device-id',
      });
      // Headers are reused, not re-read.
      expect(getHeaders).toHaveBeenCalledTimes(1);
    });

    it('login-with-otp: same OTP and request init are repeated once', async () => {
      loginWithOtp
        .mockRejectedValueOnce(alreadyRegistered())
        .mockResolvedValueOnce({ accessToken: 'token' });

      const result = await loginWithOtpWithDeviceConflictRetry(loginInput);

      expect(result.accessToken).toBe('token');
      expect(loginWithOtp).toHaveBeenCalledTimes(2);
      expect(loginWithOtp.mock.calls[1]).toEqual([
        { loginRequest: loginInput, ...baseHeaders, xDeviceId: 'existing-device-id' },
        { credentials: 'include' },
      ]);
      expect(rotateId).not.toHaveBeenCalled();
    });

    it('does not loop: a second conflict on the retry is rethrown', async () => {
      const second = alreadyRegistered('another-device-id');
      requestOtp
        .mockRejectedValueOnce(alreadyRegistered())
        .mockRejectedValueOnce(second);

      await expect(requestOtpWithDeviceConflictRetry(otpInput)).rejects.toBe(second);

      expect(requestOtp).toHaveBeenCalledTimes(2);
      expect(adoptId).toHaveBeenCalledTimes(1);
      expect(rotateId).not.toHaveBeenCalled();
    });

    it('rethrows other errors of the retry without a new UUID', async () => {
      const failure = new Error('network down');
      loginWithOtp
        .mockRejectedValueOnce(alreadyRegistered())
        .mockRejectedValueOnce(failure);

      await expect(loginWithOtpWithDeviceConflictRetry(loginInput)).rejects.toBe(failure);

      expect(loginWithOtp).toHaveBeenCalledTimes(2);
      expect(rotateId).not.toHaveBeenCalled();
    });

    it.each([
      ['missing deviceId', undefined],
      ['empty deviceId', ''],
      ['invalid deviceId', 'bad id'],
      ['identical deviceId', 'old-device-id'],
    ])('does not retry for %s', async (_label, deviceId) => {
      const error = alreadyRegistered(deviceId);
      requestOtp.mockRejectedValueOnce(error);

      await expect(requestOtpWithDeviceConflictRetry(otpInput)).rejects.toBe(error);

      expect(requestOtp).toHaveBeenCalledTimes(1);
      expect(adoptId).not.toHaveBeenCalled();
      expect(rotateId).not.toHaveBeenCalled();
    });

    it('does not retry when the backend id cannot be stored', async () => {
      adoptId.mockResolvedValue(false);
      const error = alreadyRegistered();
      requestOtp.mockRejectedValueOnce(error);

      await expect(requestOtpWithDeviceConflictRetry(otpInput)).rejects.toBe(error);

      expect(requestOtp).toHaveBeenCalledTimes(1);
      expect(rotateId).not.toHaveBeenCalled();
    });

    it('does not retry on other API errors', async () => {
      const error = new ResponseError(
        new Response(JSON.stringify({ code: 'INTERNAL' }), { status: 500 }),
      );
      requestOtp.mockRejectedValueOnce(error);

      await expect(requestOtpWithDeviceConflictRetry(otpInput)).rejects.toBe(error);

      expect(requestOtp).toHaveBeenCalledTimes(1);
      expect(adoptId).not.toHaveBeenCalled();
    });
  });
});
