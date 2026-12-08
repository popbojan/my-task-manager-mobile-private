import { useCallback, useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/auth/AuthContext';
import { useLanguage } from '@/i18n/LanguageProvider';
import {
  scheduleReminderCommandOutboxSync,
  stopReminderCommandOutboxProcessing,
} from '@/notifications/processReminderCommandOutbox';
import { subscribeReminderCommandOutboxRequests } from '@/notifications/reminderOutboxRequests';
import { useSubscriptionAccess } from '@/subscription/useSubscriptionAccess';

function readInitialAppState(): AppStateStatus {
  const current = AppState.currentState;
  if (
    current === 'active' ||
    current === 'background' ||
    current === 'inactive'
  ) {
    return current;
  }
  return 'active';
}

/**
 * Fetches and applies ReminderCommandOutbox after login / session restore and
 * when returning to the foreground. Never blocks UI — fire-and-forget + debounce.
 */
export default function ReminderCommandOutboxBootstrap() {
  const queryClient = useQueryClient();
  const { accessToken } = useAuth();
  const { t } = useLanguage();
  const subscriptionQuery = useSubscriptionAccess();
  const hasPremiumAccess = subscriptionQuery.data?.hasPremiumAccess ?? false;
  const appStateRef = useRef<AppStateStatus>(readInitialAppState());
  const tRef = useRef(t);
  const premiumRef = useRef(hasPremiumAccess);
  tRef.current = t;
  premiumRef.current = hasPremiumAccess;

  const schedule = useCallback(() => {
    if (!accessToken) {
      return;
    }
    scheduleReminderCommandOutboxSync({
      queryClient,
      accessToken,
      t: (key, params) => tRef.current(key, params),
      hasPremiumAccess: premiumRef.current,
    });
  }, [accessToken, queryClient]);

  useEffect(() => {
    if (!accessToken) {
      stopReminderCommandOutboxProcessing();
      return;
    }

    schedule();
    const unsubscribeRequests = subscribeReminderCommandOutboxRequests(schedule);

    return () => {
      unsubscribeRequests();
      stopReminderCommandOutboxProcessing();
    };
  }, [accessToken, schedule]);

  useEffect(() => {
    if (!accessToken) {
      return;
    }

    const subscription = AppState.addEventListener('change', nextState => {
      const wasBackground =
        appStateRef.current === 'background' ||
        appStateRef.current === 'inactive';
      appStateRef.current = nextState;

      if (nextState === 'active' && wasBackground) {
        schedule();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [accessToken, schedule]);

  return null;
}
