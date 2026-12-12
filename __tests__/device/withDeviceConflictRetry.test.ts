jest.mock('@/device/deviceId', () => ({
  rotateDeviceId: jest.fn(async () => 'device-2'),
  adoptDeviceId: jest.fn(async () => true),
}));

jest.mock('@/device/deviceRequestHeaders', () => ({
  getAuthDeviceHeaders: jest.fn(),
}));

jest.mock('@/device/authDeviceConflictRetry', () => ({
  isAuthDeviceConflictError: jest.fn(),
}));

import { isAuthDeviceConflictError } from '@/device/authDeviceConflictRetry';
import { ResponseError } from '@/api/generated/runtime';
import { adoptDeviceId, rotateDeviceId } from '@/device/deviceId';
import { getAuthDeviceHeaders } from '@/device/deviceRequestHeaders';
import { withDeviceConflictRetry } from '@/device/withDeviceConflictRetry';

const getHeaders = getAuthDeviceHeaders as jest.Mock;
const rotateId = rotateDeviceId as jest.Mock;
const adoptId = adoptDeviceId as jest.Mock;
const isConflict = isAuthDeviceConflictError as jest.Mock;

const headersV1 = {
  xDeviceId: 'device-1',
  xDevicePlatform: 'ANDROID',
  xAppVersion: '1.3.6',
  xDeviceModel: 'Pixel',
  xDeviceOSVersion: '14',
};

describe('withDeviceConflictRetry', () => {
  beforeEach(() => {
    getHeaders.mockReset();
    rotateId.mockClear();
    adoptId.mockReset();
    adoptId.mockResolvedValue(true);
    isConflict.mockReset();
    getHeaders
      .mockResolvedValueOnce(headersV1)
      .mockResolvedValueOnce({ ...headersV1, xDeviceId: 'device-2' });
  });

  it('returns on first success without rotating', async () => {
    const run = jest.fn(async () => 'ok');

    await expect(withDeviceConflictRetry(run)).resolves.toBe('ok');
    expect(run).toHaveBeenCalledTimes(1);
    expect(rotateId).not.toHaveBeenCalled();
  });

  it('rotates and retries once on DEVICE_MODEL_MISMATCH', async () => {
    isConflict.mockResolvedValue(true);

    const run = jest
      .fn()
      .mockRejectedValueOnce(new Error('conflict'))
      .mockResolvedValueOnce('retried');

    await expect(withDeviceConflictRetry(run)).resolves.toBe('retried');
    expect(rotateId).toHaveBeenCalledTimes(1);
    expect(run).toHaveBeenCalledTimes(2);
    expect(run.mock.calls[1][0].xDeviceId).toBe('device-2');
  });

  describe('DEVICE_ALREADY_REGISTERED (opt-in, v1.17.20)', () => {
    function alreadyRegistered(...args: [] | [unknown]): ResponseError {
      const deviceId = args.length === 0 ? 'backend-id' : args[0];
      return new ResponseError(
        new Response(
          JSON.stringify({
            statusCode: 409,
            code: 'DEVICE_ALREADY_REGISTERED',
            deviceId,
          }),
          { status: 409, headers: { 'Content-Type': 'application/json' } },
        ),
      );
    }
    const recover = { recoverAlreadyRegistered: true };

    it('adopts the backend id and retries once with the same headers except X-Device-Id', async () => {
      isConflict.mockResolvedValue(false);
      const run = jest
        .fn()
        .mockRejectedValueOnce(alreadyRegistered())
        .mockResolvedValueOnce('retried');

      await expect(
        withDeviceConflictRetry(run, getAuthDeviceHeaders as never, recover),
      ).resolves.toBe('retried');

      expect(adoptId).toHaveBeenCalledWith('backend-id');
      expect(rotateId).not.toHaveBeenCalled();
      expect(run).toHaveBeenCalledTimes(2);
      expect(run.mock.calls[1][0]).toEqual({ ...headersV1, xDeviceId: 'backend-id' });
      expect(getHeaders).toHaveBeenCalledTimes(1);
    });

    it('does not loop when the retry conflicts again', async () => {
      isConflict.mockResolvedValue(false);
      const second = alreadyRegistered('other-id');
      const run = jest
        .fn()
        .mockRejectedValueOnce(alreadyRegistered())
        .mockRejectedValueOnce(second);

      await expect(
        withDeviceConflictRetry(run, getAuthDeviceHeaders as never, recover),
      ).rejects.toBe(second);

      expect(run).toHaveBeenCalledTimes(2);
      expect(adoptId).toHaveBeenCalledTimes(1);
      expect(rotateId).not.toHaveBeenCalled();
    });

    it('is off by default — e.g. the reminder outbox never adopts an id', async () => {
      isConflict.mockResolvedValue(false);
      const error = alreadyRegistered();
      const run = jest.fn().mockRejectedValue(error);

      await expect(withDeviceConflictRetry(run)).rejects.toBe(error);

      expect(run).toHaveBeenCalledTimes(1);
      expect(adoptId).not.toHaveBeenCalled();
      expect(rotateId).not.toHaveBeenCalled();
    });

    it.each([
      ['missing deviceId', undefined],
      ['identical deviceId', 'device-1'],
    ])('does not retry for %s', async (_label, deviceId) => {
      isConflict.mockResolvedValue(false);
      const error = alreadyRegistered(deviceId);
      const run = jest.fn().mockRejectedValue(error);

      await expect(
        withDeviceConflictRetry(run, getAuthDeviceHeaders as never, recover),
      ).rejects.toBe(error);

      expect(run).toHaveBeenCalledTimes(1);
      expect(adoptId).not.toHaveBeenCalled();
    });

    it('does not retry when the backend id cannot be stored', async () => {
      isConflict.mockResolvedValue(false);
      adoptId.mockResolvedValue(false);
      const error = alreadyRegistered();
      const run = jest.fn().mockRejectedValue(error);

      await expect(
        withDeviceConflictRetry(run, getAuthDeviceHeaders as never, recover),
      ).rejects.toBe(error);

      expect(run).toHaveBeenCalledTimes(1);
    });
  });
});
