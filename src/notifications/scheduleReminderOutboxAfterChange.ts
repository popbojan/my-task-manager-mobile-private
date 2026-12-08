import type { QueryClient } from '@tanstack/react-query';
import type { TranslationKey } from '@/i18n/locales/de';
import { scheduleReminderCommandOutboxSync } from '@/notifications/processReminderCommandOutbox';
import type { SubscriptionAccessResponse } from '@/subscription/subscriptionAccessResponse';
import { subscriptionQueryKey } from '@/subscription/subscriptionQueryOptions';

type Translate = (
  key: TranslationKey,
  params?: Record<string, string>,
) => string;

/**
 * After a successful API change that may enqueue outbox work.
 * Callers must not await — keep save / close / navigation instant.
 */
export function scheduleReminderOutboxAfterChange(options: {
  queryClient: QueryClient;
  accessToken: string | null | undefined;
  t: Translate;
  hasPremiumAccess?: boolean;
}): void {
  const accessToken = options.accessToken;
  if (!accessToken) {
    return;
  }

  const cached = options.queryClient.getQueryData<SubscriptionAccessResponse>(
    subscriptionQueryKey,
  );
  const hasPremiumAccess =
    options.hasPremiumAccess ?? cached?.hasPremiumAccess ?? false;

  scheduleReminderCommandOutboxSync({
    queryClient: options.queryClient,
    accessToken,
    t: options.t,
    hasPremiumAccess,
  });
}
