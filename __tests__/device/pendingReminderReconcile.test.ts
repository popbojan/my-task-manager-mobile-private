const mockStore = new Map<string, string>();

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async (key: string) => mockStore.get(key) ?? null),
  setItem: jest.fn(async (key: string, value: string) => {
    mockStore.set(key, value);
  }),
  removeItem: jest.fn(async (key: string) => {
    mockStore.delete(key);
  }),
}));

import {
  clearPendingReminderReconcile,
  getPendingReminderReconcile,
  markPendingReminderReconcile,
} from '@/device/pendingReminderReconcile';

describe('pendingReminderReconcile', () => {
  beforeEach(() => {
    mockStore.clear();
  });

  it('runs a one-time sweep for installs without a marker, then stays quiet', async () => {
    const first = await getPendingReminderReconcile();
    expect(first).toEqual({ mode: 'new_id', raw: 'sweep' });

    await clearPendingReminderReconcile(first!);
    await expect(getPendingReminderReconcile()).resolves.toBeNull();
  });

  it('reports the mode that was marked and clears exactly that marker', async () => {
    await markPendingReminderReconcile('restored', 'abc');

    const pending = await getPendingReminderReconcile();
    expect(pending).toEqual({ mode: 'restored', raw: 'restored:abc' });

    await clearPendingReminderReconcile(pending!);
    await expect(getPendingReminderReconcile()).resolves.toBeNull();
  });

  it('keeps a newer marker written while the previous run was in flight', async () => {
    await markPendingReminderReconcile('new_id', 'first');
    const pending = await getPendingReminderReconcile();

    await markPendingReminderReconcile('new_id', 'second');
    await clearPendingReminderReconcile(pending!);

    await expect(getPendingReminderReconcile()).resolves.toEqual({
      mode: 'new_id',
      raw: 'new_id:second',
    });
  });
});
