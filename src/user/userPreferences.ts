import type { QueryClient } from '@tanstack/react-query';
import type {
  UpdateUserPreferencesRequest,
  User,
  UserPreferencesResponse,
} from '@/api/generated';
import { authApi } from '@/api/authClient';
import { isAuthDeviceConflictError } from '@/device/authDeviceConflictRetry';
import { rotateDeviceId } from '@/device/deviceId';
import { getPreferencesDeviceHeaders } from '@/device/deviceRequestHeaders';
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
): Promise<UserPreferencesResponse> {
  const deviceHeaders = await getPreferencesDeviceHeaders();
  return authApi.updateUserPreferences({
    updateUserPreferencesRequest: patch,
    ...deviceHeaders,
  });
}

/**
 * PATCH preferences with required device headers. On platform/model mismatch,
 * rotate installation id once and retry (same as auth OTP).
 */
export async function patchUserPreferences(
  queryClient: QueryClient,
  accessToken: string | null,
  patch: UpdateUserPreferencesRequest,
): Promise<UserPreferencesResponse> {
  let preferences: UserPreferencesResponse;
  try {
    preferences = await updateUserPreferencesOnce(patch);
  } catch (error) {
    if (!(await isAuthDeviceConflictError(error))) {
      throw error;
    }
    await rotateDeviceId();
    preferences = await updateUserPreferencesOnce(patch);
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
