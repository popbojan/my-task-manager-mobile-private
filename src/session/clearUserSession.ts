import type { QueryClient } from '@tanstack/react-query';
import { authApi, authRequestInit } from '@/api/authClient';
import { cancelDailyOpenTasksReminderTrigger } from '@/notifications/dailyOpenTasksReminderScheduler';
import {
  DEFAULT_DAILY_OPEN_TASKS_REMINDER_PREFS,
  saveDailyOpenTasksReminderPrefs,
} from '@/notifications/dailyOpenTasksReminderPrefs';
import { stopReminderCommandOutboxProcessing } from '@/notifications/processReminderCommandOutbox';
import { cancelRecurringReminderTriggers } from '@/notifications/recurringReminderScheduler';
import { logOutRevenueCat } from '@/revenuecat/revenueCatService';
import { clearSubscriptionSessionQueries } from '@/subscription/clearSubscriptionSession';
import { revenueCatOfferingsQueryKey } from '@/revenuecat/useRevenueCatOfferings';
import { clearRecurringSessionQueries } from '@/recurring/recurringQueryKeys';
import { currentUserQueryKey } from '@/user/currentUserQuery';

type ClearUserSessionOptions = {
  queryClient: QueryClient;
  setAccessToken: (token: string | null) => void;
  callBackendLogout?: boolean;
};

/**
 * Logout order (spec §8 Mobile):
 * 1. Stop reminder outbox + clear local triggers (account isolation)
 * 2. RevenueCat logOut()
 * 3. Backend logout (optional)
 * 4. Clear local auth + subscription + user caches
 */
export async function clearUserSession({
  queryClient,
  setAccessToken,
  callBackendLogout = true,
}: ClearUserSessionOptions): Promise<void> {
  stopReminderCommandOutboxProcessing();
  // Fire-and-forget native cleanup — must not delay token clear.
  void cancelDailyOpenTasksReminderTrigger().catch(() => undefined);
  void cancelRecurringReminderTriggers().catch(() => undefined);
  void saveDailyOpenTasksReminderPrefs(
    DEFAULT_DAILY_OPEN_TASKS_REMINDER_PREFS,
  ).catch(() => undefined);

  await logOutRevenueCat();

  if (callBackendLogout) {
    try {
      await authApi.logout(authRequestInit);
    } catch {
      // Session may already be invalid.
    }
  }

  clearRecurringSessionQueries(queryClient);
  clearSubscriptionSessionQueries(queryClient);
  queryClient.removeQueries({ queryKey: revenueCatOfferingsQueryKey });
  queryClient.removeQueries({ queryKey: ['current-user'] });
  queryClient.removeQueries({
    predicate: query => query.queryKey[0] === currentUserQueryKey(null)[0],
  });
  setAccessToken(null);
}
