import type { QueryClient } from '@tanstack/react-query';
import type {
  UpdateUserPreferencesRequest,
  User,
  UserPreferencesResponse,
} from '@/api/generated';
import { authApi } from '@/api/authClient';
import { isAuthDeviceConflictError } from '@/device/authDeviceConflictRetry';
import { resolveAlreadyRegisteredRetryHeaders } from '@/device/deviceAlreadyRegistered';
import { rotateDeviceId } from '@/device/deviceId';
import {
  getPreferencesDeviceHeaders,
  type DeviceRequestHeaders,
} from '@/device/deviceRequestHeaders';
import {
  buildPersonalIntroPreferencesPatch,
  type PersonalIntroFocusInput,
} from '@/onboarding/personalIntroPreferences';
import { currentUserQueryKey } from '@/user/currentUserQuery';

export function applyPreferencesToCurrentUser(
  user: User,
  preferences: UserPreferencesResponse,
): User {
  return {
    ...user,
    language: preferences.language,
    timezone: preferences.timezone,
    personalIntroSeenAt: preferences.personalIntroSeenAt,
    mobileOnboardingSeenAt: preferences.mobileOnboardingSeenAt,
    webOnboardingSeenAt: preferences.webOnboardingSeenAt,
    personalFocusTaskName: preferences.personalFocusTaskName,
    personalFocusMotivation: preferences.personalFocusMotivation,
    device: preferences.device,
  };
}

async function updateUserPreferencesOnce(
  patch: UpdateUserPreferencesRequest,
  deviceHeaders: DeviceRequestHeaders,
): Promise<UserPreferencesResponse> {
  return authApi.updateUserPreferences({
    updateUserPreferencesRequest: patch,
    ...deviceHeaders,
  });
}

/**
 * PATCH preferences with required device headers. One retry on a device
 * conflict (same as auth OTP): platform/model mismatch → rotate the
 * installation id; DEVICE_ALREADY_REGISTERED → adopt the backend deviceId and
 * repeat the same request (only X-Device-Id changes).
 */
export async function patchUserPreferences(
  queryClient: QueryClient,
  accessToken: string | null,
  patch: UpdateUserPreferencesRequest,
): Promise<UserPreferencesResponse> {
  let preferences: UserPreferencesResponse;
  const deviceHeaders = await getPreferencesDeviceHeaders();
  try {
    preferences = await updateUserPreferencesOnce(patch, deviceHeaders);
  } catch (error) {
    const adoptedHeaders = await resolveAlreadyRegisteredRetryHeaders(
      error,
      deviceHeaders,
    );
    if (adoptedHeaders) {
      preferences = await updateUserPreferencesOnce(patch, adoptedHeaders);
    } else if (!(await isAuthDeviceConflictError(error))) {
      throw error;
    } else {
      await rotateDeviceId();
      preferences = await updateUserPreferencesOnce(
        patch,
        await getPreferencesDeviceHeaders(),
      );
    }
  }

  if (accessToken) {
    queryClient.setQueryData<User>(
      currentUserQueryKey(accessToken),
      currentUser => {
        if (!currentUser) {
          return currentUser;
        }

        return applyPreferencesToCurrentUser(currentUser, preferences);
      },
    );
  }

  return preferences;
}

export async function markPersonalIntroSeen(
  queryClient: QueryClient,
  accessToken: string | null,
  focus?: PersonalIntroFocusInput,
): Promise<void> {
  await patchUserPreferences(
    queryClient,
    accessToken,
    buildPersonalIntroPreferencesPatch(focus),
  );
}

export async function markMobileOnboardingSeen(
  queryClient: QueryClient,
  accessToken: string | null,
): Promise<void> {
  await patchUserPreferences(queryClient, accessToken, {
    mobileOnboardingSeenAt: new Date(),
  });
}
