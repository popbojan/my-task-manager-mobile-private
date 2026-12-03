jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
}));

import { Language, type User } from '@/api/generated';
import { dailyOpenTasksReminderPrefsFromUser } from '@/notifications/dailyOpenTasksReminderPrefs';

const baseUser: User = {
  id: 'user-1',
  email: 'user@example.com',
  language: Language.En,
  timezone: 'Europe/Berlin',
  personalIntroSeenAt: null,
  mobileOnboardingSeenAt: null,
  webOnboardingSeenAt: null,
  personalFocusTaskName: null,
  personalFocusMotivation: null,
  device: null,
};

describe('dailyOpenTasksReminderPrefsFromUser', () => {
  it('uses defaults when device is null', () => {
    expect(dailyOpenTasksReminderPrefsFromUser(baseUser)).toEqual({
      enabled: true,
      notificationTime: '20:00',
    });
  });

  it('reads device notification settings when present', () => {
    expect(
      dailyOpenTasksReminderPrefsFromUser({
        ...baseUser,
        device: {
          deviceId: 'd1',
          platform: 'ANDROID',
          appVersion: '1.0.0',
          manufacturer: null,
          model: 'Pixel',
          osName: 'Android',
          osVersion: '14',
          browserName: null,
          browserVersion: null,
          notificationsEnabled: false,
          notificationTime: '08:30',
        },
      }),
    ).toEqual({
      enabled: false,
      notificationTime: '08:30',
    });
  });

  it('treats null device notificationsEnabled as disabled', () => {
    expect(
      dailyOpenTasksReminderPrefsFromUser({
        ...baseUser,
        device: {
          deviceId: 'd1',
          platform: 'ANDROID',
          appVersion: null,
          manufacturer: null,
          model: null,
          osName: null,
          osVersion: null,
          browserName: null,
          browserVersion: null,
          notificationsEnabled: null,
          notificationTime: null,
        },
      }),
    ).toEqual({
      enabled: false,
      notificationTime: '20:00',
    });
  });
});
