jest.mock('@/notifications/reminderCommandOutboxApi', () => ({
  fetchReminderCommandOutbox: jest.fn(),
  ackReminderCommandOutboxEntry: jest.fn(),
}));

jest.mock('@/notifications/applyReminderCommandOutboxItem', () => ({
  applyReminderCommandOutboxItem: jest.fn(),
}));

import { QueryClient } from '@tanstack/react-query';
import { ReminderCommand } from '@/api/generated';
import { ResponseError } from '@/api/generated/runtime';
import { applyReminderCommandOutboxItem } from '@/notifications/applyReminderCommandOutboxItem';
import {
  ackReminderCommandOutboxEntry,
  fetchReminderCommandOutbox,
} from '@/notifications/reminderCommandOutboxApi';
import {
  flushReminderCommandOutboxSync,
  stopReminderCommandOutboxProcessing,
} from '@/notifications/processReminderCommandOutbox';

const fetchOutbox = fetchReminderCommandOutbox as jest.Mock;
const ackOutbox = ackReminderCommandOutboxEntry as jest.Mock;
const applyItem = applyReminderCommandOutboxItem as jest.Mock;

const dailyItem = {
  id: 'outbox-1',
  userId: 'user-1',
  deviceId: 'device-1',
  platform: 'ANDROID',
  reminderType: 'daily_review' as const,
  command: ReminderCommand.Upsert,
  taskId: null,
  notificationId: 'daily-review-reminder',
  revision: 3,
};

describe('processReminderCommandOutbox', () => {
  const queryClient = new QueryClient();
  const ctx = {
    queryClient,
    accessToken: 'token',
    t: (key: string) => key,
    hasPremiumAccess: true,
  };

  beforeEach(() => {
    stopReminderCommandOutboxProcessing();
    fetchOutbox.mockReset();
    ackOutbox.mockReset();
    applyItem.mockReset();
  });

  afterEach(() => {
    stopReminderCommandOutboxProcessing();
  });

  it('applies then acks with the received revision', async () => {
    fetchOutbox
      .mockResolvedValueOnce([dailyItem])
      .mockResolvedValueOnce([]);
    applyItem.mockResolvedValue(undefined);
    ackOutbox.mockResolvedValue(undefined);

    await flushReminderCommandOutboxSync(ctx);

    expect(applyItem).toHaveBeenCalledWith(dailyItem, ctx);
    expect(ackOutbox).toHaveBeenCalledWith('outbox-1', 3);
  });

  it('does not ack when local apply fails', async () => {
    fetchOutbox.mockResolvedValueOnce([dailyItem]);
    applyItem.mockRejectedValue(new Error('reminder-permission-denied'));

    await flushReminderCommandOutboxSync(ctx);

    expect(ackOutbox).not.toHaveBeenCalled();
  });

  it('refetches when ack reports OUTBOX_REVISION_MISMATCH', async () => {
    const newer = { ...dailyItem, command: ReminderCommand.Cancel, revision: 4 };
    fetchOutbox
      .mockResolvedValueOnce([dailyItem])
      .mockResolvedValueOnce([newer])
      .mockResolvedValueOnce([]);
    applyItem.mockResolvedValue(undefined);
    ackOutbox
      .mockRejectedValueOnce(
        new ResponseError(
          new Response(
            JSON.stringify({
              code: 'OUTBOX_REVISION_MISMATCH',
              statusCode: 409,
            }),
            { status: 409 },
          ),
        ),
      )
      .mockResolvedValueOnce(undefined);

    await flushReminderCommandOutboxSync(ctx);

    expect(applyItem).toHaveBeenCalledTimes(2);
    expect(ackOutbox).toHaveBeenLastCalledWith('outbox-1', 4);
  });

  it('stops processing after logout generation bump', async () => {
    let resolveApply: (() => void) | undefined;
    fetchOutbox.mockResolvedValueOnce([dailyItem]);
    applyItem.mockImplementation(
      () =>
        new Promise<void>(resolve => {
          resolveApply = resolve;
        }),
    );

    const run = flushReminderCommandOutboxSync(ctx);
    await new Promise<void>(resolve => setTimeout(resolve, 0));
    stopReminderCommandOutboxProcessing();
    resolveApply?.();
    await run;

    expect(ackOutbox).not.toHaveBeenCalled();
  });
});
