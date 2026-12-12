jest.mock('@/api/authClient', () => ({
  authApi: {
    getRecurringTasks: jest.fn(),
    getRecurringTask: jest.fn(),
    createRecurringTask: jest.fn(),
    updateRecurringTask: jest.fn(),
    deleteRecurringTask: jest.fn(),
    getReminderCommandOutbox: jest.fn(),
  },
}));

jest.mock('@/device/deviceId', () => ({
  rotateDeviceId: jest.fn(async () => 'rotated-id'),
  adoptDeviceId: jest.fn(async () => true),
}));

const mockHeaders = {
  xDeviceId: 'sent-id',
  xDevicePlatform: 'ANDROID',
  xAppVersion: '1.3.9',
  xDeviceModel: 'Pixel',
  xDeviceOSVersion: '14',
};

jest.mock('@/device/deviceRequestHeaders', () => ({
  getAuthDeviceHeaders: jest.fn(async () => mockHeaders),
  getRecurringTaskDeviceHeaders: jest.fn(async () => mockHeaders),
}));

import { authApi } from '@/api/authClient';
import { ResponseError } from '@/api/generated/runtime';
import { adoptDeviceId } from '@/device/deviceId';
import { fetchReminderCommandOutbox } from '@/notifications/reminderCommandOutboxApi';
import {
  createRecurringTask,
  deleteRecurringTask,
  getRecurringTask,
  getRecurringTasks,
  updateRecurringTask,
} from '@/recurring/recurringTasksApi';

const api = authApi as unknown as Record<string, jest.Mock>;
const adoptId = adoptDeviceId as jest.Mock;

function alreadyRegistered(): ResponseError {
  return new ResponseError(
    new Response(
      JSON.stringify({
        statusCode: 409,
        code: 'DEVICE_ALREADY_REGISTERED',
        deviceId: 'backend-id',
      }),
      { status: 409, headers: { 'Content-Type': 'application/json' } },
    ),
  );
}

const operations: Array<[string, () => Promise<unknown>]> = [
  ['getRecurringTasks', () => getRecurringTasks()],
  ['getRecurringTask', () => getRecurringTask('task-1')],
  [
    'createRecurringTask',
    () => createRecurringTask({ title: 'T' } as never),
  ],
  [
    'updateRecurringTask',
    () => updateRecurringTask('task-1', { title: 'T2' } as never),
  ],
  ['deleteRecurringTask', () => deleteRecurringTask('task-1')],
];

describe('recurring task endpoints: DEVICE_ALREADY_REGISTERED recovery', () => {
  beforeEach(() => {
    Object.values(api).forEach(fn => fn.mockReset());
    adoptId.mockClear();
  });

  it.each(operations)(
    '%s adopts the backend id and repeats the call once',
    async (name, call) => {
      api[name]
        .mockRejectedValueOnce(alreadyRegistered())
        .mockResolvedValueOnce('ok');

      await expect(call()).resolves.toBeDefined();

      expect(adoptId).toHaveBeenCalledWith('backend-id');
      expect(api[name]).toHaveBeenCalledTimes(2);
      expect(api[name].mock.calls[0][0]).toMatchObject({ xDeviceId: 'sent-id' });
      expect(api[name].mock.calls[1][0]).toMatchObject({ xDeviceId: 'backend-id' });
    },
  );

  it.each(operations)('%s does not loop on a second conflict', async (name, call) => {
    api[name].mockRejectedValue(alreadyRegistered());

    await expect(call()).rejects.toBeInstanceOf(ResponseError);

    expect(api[name]).toHaveBeenCalledTimes(2);
    expect(adoptId).toHaveBeenCalledTimes(1);
  });

  it('the reminder outbox is not a contract-listed endpoint: no recovery', async () => {
    api.getReminderCommandOutbox.mockRejectedValue(alreadyRegistered());

    await expect(fetchReminderCommandOutbox()).rejects.toBeInstanceOf(ResponseError);

    expect(api.getReminderCommandOutbox).toHaveBeenCalledTimes(1);
    expect(adoptId).not.toHaveBeenCalled();
  });
});
