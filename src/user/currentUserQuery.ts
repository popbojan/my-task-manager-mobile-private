import type { QueryClient } from '@tanstack/react-query';
import type { User } from '@/api/generated';
import { authApi } from '@/api/authClient';
import { getCurrentUserDeviceHeaders } from '@/device/deviceRequestHeaders';
import { shouldSyncDeviceField } from '@/device/shouldSyncDeviceField';
import { getDeviceOsVersion } from '@/device/deviceSystemInfo';
import {
  dailyOpenTasksReminderPrefsFromUser,
  saveDailyOpenTasksReminderPrefs,
} from '@/notifications/dailyOpenTasksReminderPrefs';
import { requestReminderCommandOutboxSync } from '@/notifications/reminderOutboxRequests';
import {
  getDeviceTimezone,
  refreshDeviceTimezone,
} from '@/user/deviceTimezone';
import { getMobileAppVersion } from '@/user/mobileAppVersion';
import { shouldUpdateDeviceTimezone } from '@/user/shouldUpdateDeviceTimezone';
import {
  applyPreferencesToCurrentUser,
  patchUserPreferences,
} from '@/user/userPreferences';

export function currentUserQueryKey(accessToken: string | null) {
  return ['current-user', accessToken] as const;
}

export const currentUserQueryOptions = {
  staleTime: Number.POSITIVE_INFINITY,
  refetchOnMount: false,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
} as const;

let deviceSyncInFlight: Promise<User> | null = null;

function resolveDeviceSyncNeeds(user: User): {
  needsTimezoneSync: boolean;
  needsAppVersionSync: boolean;
  needsOsVersionSync: boolean;
} {
  const deviceTimezone = getDeviceTimezone();
  const installedAppVersion = getMobileAppVersion();
  const localOsVersion = getDeviceOsVersion();

  return {
    needsTimezoneSync: shouldUpdateDeviceTimezone(
      user.timezone,
      deviceTimezone,
    ),
    // Preferences create/update the device (1.17.12); compare against device fields.
    needsAppVersionSync: shouldSyncDeviceField(
      user.device?.appVersion,
      installedAppVersion,
    ),
    needsOsVersionSync: shouldSyncDeviceField(
      user.device?.osVersion,
      localOsVersion,
    ),
  };
}

/**
 * PATCH preferences only when timezone / device appVersion / device osVersion
 * differ. Dedupes overlapping start / post-login / foreground calls.
 */
export async function syncDevicePreferencesIfNeeded(
  queryClient: QueryClient,
  accessToken: string | null,
  user: User,
): Promise<User> {
  if (deviceSyncInFlight) {
    // The running sync may carry an OLDER device value (e.g. the user flipped
    // the phone timezone again meanwhile). Wait, then re-evaluate against the
    // result instead of dropping the newer change.
    const settledUser = await deviceSyncInFlight;
    return syncDevicePreferencesIfNeeded(queryClient, accessToken, settledUser);
  }

  deviceSyncInFlight = (async () => {
    const {
      needsTimezoneSync,
      needsAppVersionSync,
      needsOsVersionSync,
    } = resolveDeviceSyncNeeds(user);

    if (!needsTimezoneSync && !needsAppVersionSync && !needsOsVersionSync) {
      return user;
    }

    const deviceTimezone = getDeviceTimezone();
    const installedAppVersion = getMobileAppVersion();

    // Body is required; include timezone whenever we sync (also for version-only).
    const preferences = await patchUserPreferences(queryClient, accessToken, {
      timezone: deviceTimezone,
    });

    if (needsTimezoneSync) {
      void queryClient
        .invalidateQueries({ queryKey: ['recurring-tasks'] })
        .catch(() => undefined);
      void queryClient
        .invalidateQueries({ queryKey: ['recurring-task-progress'] })
        .catch(() => undefined);
      void queryClient
        .invalidateQueries({ queryKey: ['history'] })
        .catch(() => undefined);

      // Timezone change may enqueue reminder upserts — Bootstrap applies with real `t`.
      requestReminderCommandOutboxSync();
    }

    let updatedUser = applyPreferencesToCurrentUser(user, preferences);
    if (needsAppVersionSync && updatedUser.device) {
      updatedUser = {
        ...updatedUser,
        device: { ...updatedUser.device, appVersion: installedAppVersion },
      };
    }
    if (needsOsVersionSync && updatedUser.device) {
      updatedUser = {
        ...updatedUser,
        device: {
          ...updatedUser.device,
          osVersion: getDeviceOsVersion(),
        },
      };
    }

    if (accessToken) {
      queryClient.setQueryData(currentUserQueryKey(accessToken), updatedUser);
    }

    await saveDailyOpenTasksReminderPrefs(
      dailyOpenTasksReminderPrefsFromUser(updatedUser),
    ).catch(() => undefined);

    return updatedUser;
  })().finally(() => {
    deviceSyncInFlight = null;
  });

  return deviceSyncInFlight;
}

export async function loadCurrentUserWithTimezoneSync(
  queryClient: QueryClient,
  accessToken: string | null,
): Promise<User> {
  // Hermes caches the zone — read the real system value before comparing.
  await refreshDeviceTimezone();
  const deviceHeaders = await getCurrentUserDeviceHeaders();
  const user = await authApi.getCurrentUser(deviceHeaders);

  // Keep local cache aligned with Railway so Android flush uses server prefs.
  await saveDailyOpenTasksReminderPrefs(
    dailyOpenTasksReminderPrefsFromUser(user),
  ).catch(() => undefined);

  if (accessToken) {
    queryClient.setQueryData(currentUserQueryKey(accessToken), user);
  }

  return syncDevicePreferencesIfNeeded(queryClient, accessToken, user);
}

/** Foreground / post-login: use cached user when present. */
export async function syncCachedDevicePreferencesIfNeeded(
  queryClient: QueryClient,
  accessToken: string | null,
): Promise<void> {
  if (!accessToken) {
    return;
  }

  await refreshDeviceTimezone();

  const cached = queryClient.getQueryData<User>(
    currentUserQueryKey(accessToken),
  );
  if (!cached) {
    return;
  }

  await syncDevicePreferencesIfNeeded(queryClient, accessToken, cached);
}
