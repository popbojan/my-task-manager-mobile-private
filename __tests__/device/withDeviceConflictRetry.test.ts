jest.mock('@/device/deviceId', () => ({
  rotateDeviceId: jest.fn(async () => 'device-2'),
}));

jest.mock('@/device/deviceRequestHeaders', () => ({
  getAuthDeviceHeaders: jest.fn(),
}));

jest.mock('@/device/authDeviceConflictRetry', () => ({
  isAuthDeviceConflictError: jest.fn(),
}));

import { isAuthDeviceConflictError } from '@/device/authDeviceConflictRetry';
import { rotateDeviceId } from '@/device/deviceId';
import { getAuthDeviceHeaders } from '@/device/deviceRequestHeaders';
import { withDeviceConflictRetry } from '@/device/withDeviceConflictRetry';

const getHeaders = getAuthDeviceHeaders as jest.Mock;
const rotateId = rotateDeviceId as jest.Mock;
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
});
