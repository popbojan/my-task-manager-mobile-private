import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/auth/AuthContext';
import { getApiBaseUrl } from '@/config/api';
import {
  buildResetBoundaryPollDelaysMs,
  buildResetPollSchedule,
  hasNextResetAdvanced,
  hasTodaysResetRecorded,
  isInResetPollWindow,
  isResetCacheStale,
  minNextResetAtMs,
  msUntilNextResetPollCycle,
  readLocalTimeParts,
  resolveRecurringResetTimezone,
  shouldCatchUpResetPoll,
} from '@/recurring/recurringResetPollingUtils';
import {
  recurringTaskProgressQueryKey,
  recurringTasksQueryKey,
} from '@/recurring/recurringQueryKeys';
import { getRecurringTasks } from '@/recurring/recurringTasksApi';
import { isApiPremiumRequiredError } from '@/utils/apiError';
import { isPremiumPreviewTask } from '@/utils/recurringPremiumPreview';
import { useCurrentUser } from '@/user/useCurrentUser';
import { useSubscriptionAccess } from '@/subscription/useSubscriptionAccess';

export default function RecurringTaskResetPolling() {
  const { accessToken } = useAuth();
  const currentUserQuery = useCurrentUser();
  const subscriptionQuery = useSubscriptionAccess();
  const queryClient = useQueryClient();
  const hasPremiumAccess = subscriptionQuery.data?.hasPremiumAccess ?? false;
  const subscriptionReady =
    !subscriptionQuery.isLoading && subscriptionQuery.isFetched;
  const baselineNextResetMsRef = useRef<number | null>(null);
  const timeoutIdsRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const sessionGenerationRef = useRef(0);
  const windowCycleFinishedRef = useRef(false);
  const staleCatchUpInFlightRef = useRef(false);

  useEffect(() => {
    if (!accessToken || !subscriptionReady || !hasPremiumAccess) {
      return;
    }

    const timeZone = resolveRecurringResetTimezone(currentUserQuery.data?.timezone);
    let cancelled = false;
    const sessionGeneration = ++sessionGenerationRef.current;

    function clearScheduledPolls() {
      for (const timeoutId of timeoutIdsRef.current) {
        clearTimeout(timeoutId);
      }
      timeoutIdsRef.current = [];
    }

    function scheduleTimeout(delayMs: number, run: () => void) {
      const timeoutId = setTimeout(() => {
        if (cancelled || sessionGenerationRef.current !== sessionGeneration) {
          return;
        }

        run();
      }, delayMs);

      timeoutIdsRef.current.push(timeoutId);
    }

    async function refetchRecurringTasksAfterReset() {
      await queryClient.invalidateQueries({
        queryKey: recurringTaskProgressQueryKey(accessToken),
      });
      await queryClient.invalidateQueries({ queryKey: ['history'] });
    }

    async function pollOnce(): Promise<boolean> {
      if (cancelled || sessionGenerationRef.current !== sessionGeneration) {
        return true;
      }

      try {
        if (__DEV__) {
          console.info(`[reset-poll] GET ${getApiBaseUrl()}/recurring-tasks`);
        }

        const tasks = await getRecurringTasks();
        queryClient.setQueryData(recurringTasksQueryKey(accessToken), tasks);

        const realTasks = tasks.filter(task => !isPremiumPreviewTask(task.id));

        if (realTasks.length === 0) {
          return true;
        }

        if (baselineNextResetMsRef.current === null) {
          baselineNextResetMsRef.current = minNextResetAtMs(tasks);
        }

        if (baselineNextResetMsRef.current === null) {
          return true;
        }

        if (
          hasNextResetAdvanced(baselineNextResetMsRef.current, tasks) ||
          hasTodaysResetRecorded(tasks, timeZone)
        ) {
          await refetchRecurringTasksAfterReset();
          return true;
        }
      } catch (error) {
        if (isApiPremiumRequiredError(error)) {
          return true;
        }
        // Keep polling within the window; the next minute may succeed.
      }

      return false;
    }

    function readCachedTasks() {
      return queryClient.getQueryData<
        Awaited<ReturnType<typeof getRecurringTasks>>
      >(recurringTasksQueryKey(accessToken));
    }

    /**
     * Safety net independent of the midnight window: once the cached
     * `nextResetAt` has passed, Heute still shows yesterday's statuses (missed
     * window, failed polls, long background, timezone change). Reload them.
     */
    async function catchUpStaleCache() {
      if (staleCatchUpInFlightRef.current) {
        return;
      }

      staleCatchUpInFlightRef.current = true;
      try {
        const tasks = await getRecurringTasks();
        if (cancelled || sessionGenerationRef.current !== sessionGeneration) {
          return;
        }

        queryClient.setQueryData(recurringTasksQueryKey(accessToken), tasks);
        await refetchRecurringTasksAfterReset();
      } catch {
        // Next minute's chunk (or resume) retries.
      } finally {
        staleCatchUpInFlightRef.current = false;
      }
    }

    function catchUpIfCacheStale(now = new Date()): boolean {
      if (!isResetCacheStale(readCachedTasks(), now.getTime())) {
        return false;
      }

      void catchUpStaleCache();
      return true;
    }

    function finishPollWindowCycle(from = new Date()) {
      clearScheduledPolls();
      baselineNextResetMsRef.current = null;
      windowCycleFinishedRef.current = true;

      const waitMs = Math.min(
        msUntilNextResetPollCycle(timeZone, from),
        60_000,
      );
      scheduleTimeout(waitMs, () => {
        windowCycleFinishedRef.current = false;
        catchUpIfCacheStale();
        planNextWindow(new Date());
      });
    }

    function armPollDelays(delaysMs: number[]) {
      windowCycleFinishedRef.current = false;
      baselineNextResetMsRef.current = null;

      const cachedTasks = queryClient.getQueryData<
        Awaited<ReturnType<typeof getRecurringTasks>>
      >(recurringTasksQueryKey(accessToken));
      if (cachedTasks?.length) {
        baselineNextResetMsRef.current = minNextResetAtMs(cachedTasks);
      }

      delaysMs.forEach((delayMs, index) => {
        scheduleTimeout(delayMs, () => {
          void (async () => {
            const done = await pollOnce();
            if (done) {
              finishPollWindowCycle();
              return;
            }

            if (index === delaysMs.length - 1) {
              finishPollWindowCycle();
            }
          })();
        });
      });

      // Exact-boundary GETs (+1.5s / +6s after 00:00) so Heute flips within
      // seconds instead of waiting for the next 30s tick. Late-finishing 30s
      // polls are cancelled by finishPollWindowCycle once the reset is seen.
      buildResetBoundaryPollDelaysMs(timeZone, new Date(), cachedTasks).forEach(
        delayMs => {
          scheduleTimeout(delayMs, () => {
            void (async () => {
              const done = await pollOnce();
              if (done) {
                finishPollWindowCycle();
              }
            })();
          });
        },
      );
    }

    function planNextWindow(from = new Date()) {
      if (cancelled || sessionGenerationRef.current !== sessionGeneration) {
        return;
      }

      clearScheduledPolls();
      baselineNextResetMsRef.current = null;

      const plan = buildResetPollSchedule(timeZone, from);

      if (plan.mode === 'active') {
        if (plan.delaysMs.length === 0) {
          finishPollWindowCycle(from);
          return;
        }
        armPollDelays(plan.delaysMs);
        return;
      }

      // Chunked wait: re-plan at least every minute so we enter the window even
      // if a multi-hour timer was paused while the app was backgrounded.
      scheduleTimeout(plan.waitMs, () => {
        catchUpIfCacheStale();
        planNextWindow(new Date());
      });
    }

    function resumeCatchUp() {
      const now = new Date();
      const parts = readLocalTimeParts(now, timeZone);
      const cachedTasks = readCachedTasks();
      const stale = isResetCacheStale(cachedTasks, now.getTime());

      if (!stale && !shouldCatchUpResetPoll(parts, cachedTasks, timeZone, now)) {
        return;
      }

      windowCycleFinishedRef.current = false;

      if (stale) {
        void catchUpStaleCache();
      }

      if (isInResetPollWindow(parts)) {
        if (timeoutIdsRef.current.length > 0) {
          return;
        }
        planNextWindow(now);
        return;
      }

      if (stale) {
        // Stale catch-up above already fetched; no second GET.
        return;
      }

      // Missed the window (e.g. screen off until 00:15) — one catch-up GET.
      clearScheduledPolls();
      void (async () => {
        const done = await pollOnce();
        if (done || !isInResetPollWindow(readLocalTimeParts(new Date(), timeZone))) {
          finishPollWindowCycle();
        }
      })();
    }

    planNextWindow();

    const appStateSubscription = AppState.addEventListener(
      'change',
      (nextState: AppStateStatus) => {
        if (nextState === 'active') {
          resumeCatchUp();
        }
      },
    );

    return () => {
      cancelled = true;
      clearScheduledPolls();
      appStateSubscription.remove();
    };
  }, [
    accessToken,
    currentUserQuery.data?.timezone,
    hasPremiumAccess,
    queryClient,
    subscriptionReady,
  ]);

  return null;
}
