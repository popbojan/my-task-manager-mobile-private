import { useMemo } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQueries, useQuery } from '@tanstack/react-query';
import { RecurringTaskStatus } from '@/api/generated';
import { authApi } from '@/api/authClient';
import { useAuth } from '@/auth/AuthContext';
import { historyMonthQueryKey } from '@/history/historyQueryKeys';
import { resolveHistoryResponseForDisplay } from '@/history/historyResponseCalendarDate';
import { useCurrentCalendarDate } from '@/history/useCurrentCalendarDate';
import { useLanguage } from '@/i18n/LanguageProvider';
import AppBrandHeader from '@/components/AppBrandHeader';
import MasteryProfileHero, {
  MasteryStatsGrid,
} from '@/pages/recurring-tasks/MasteryProfileHero';
import { recurringTheme } from '@/pages/recurring-tasks/recurringTheme';
import NextLevelGoalCard from '@/pages/progress/NextLevelGoalCard';
import ProgressSectionHeader from '@/pages/progress/ProgressSectionHeader';
import ProgressWeekStrip from '@/pages/progress/ProgressWeekStrip';
import StreakRecordCard from '@/pages/progress/StreakRecordCard';
import {
  recurringTaskProgressQueryKey,
  recurringTasksQueryKey,
} from '@/recurring/recurringQueryKeys';
import { getRecurringTasks } from '@/recurring/recurringTasksApi';
import { shouldShowRecurringPremiumPreview } from '@/recurring/recurringPremiumGate';
import { useSubscriptionAccess } from '@/subscription/useSubscriptionAccess';
import { isApiPremiumRequiredError, shouldRetryApiQuery } from '@/utils/apiError';
import { computeLevelProgress } from '@/utils/masteryProgress';
import {
  DEFAULT_RECURRING_PROGRESS,
  normalizeRecurringProgress,
} from '@/utils/recurringProgress';
import PremiumStatusBar from '@/pages/subscription/PremiumStatusBar';
import { useAppRefresh } from '@/refresh/useAppRefresh';
import { useRefreshControl } from '@/refresh/useRefreshControl';
import { useCurrentUser } from '@/user/useCurrentUser';
import { getDeviceTimezone } from '@/user/deviceTimezone';
import {
  rollingCalendarDatesEndingToday,
  uniqueMonthKeysForCalendarDates,
} from '@/utils/calendarDateInTimeZone';
import { indexHistoryDaysByDate } from '@/utils/historyCalendar';

const heroSource = require('@/assets/images/recurring-hero-boxing.jpg');

type ProgressScreenProps = {
  onOpenSubscription?: () => void;
};

export default function ProgressScreen({ onOpenSubscription }: ProgressScreenProps) {
  const { height: windowHeight, width: windowWidth } = useWindowDimensions();
  const heroHeight = Math.min(
    Math.max(Math.round(windowHeight * 0.21), 175),
    198,
  );
  const { t } = useLanguage();
  const { accessToken } = useAuth();
  const currentUserQuery = useCurrentUser();
  const timeZone = currentUserQuery.data?.timezone ?? getDeviceTimezone();
  const calendarDate = useCurrentCalendarDate(timeZone);
  const stripCalendarDates = useMemo(
    () => rollingCalendarDatesEndingToday(calendarDate, 7),
    [calendarDate],
  );
  const historyMonths = useMemo(
    () => uniqueMonthKeysForCalendarDates(stripCalendarDates),
    [stripCalendarDates],
  );
  const { refreshing, onRefresh } = useAppRefresh('progress');
  const refreshControl = useRefreshControl({ refreshing, onRefresh });
  const subscriptionQuery = useSubscriptionAccess();
  const hasPremiumAccess = subscriptionQuery.data?.hasPremiumAccess ?? false;
  const subscriptionReady =
    !subscriptionQuery.isLoading && subscriptionQuery.isFetched;

  const tasksQuery = useQuery({
    queryKey: recurringTasksQueryKey(accessToken),
    queryFn: () => getRecurringTasks(),
    enabled: !!accessToken && hasPremiumAccess,
    retry: shouldRetryApiQuery,
  });

  const progressQuery = useQuery({
    queryKey: recurringTaskProgressQueryKey(accessToken),
    queryFn: () => authApi.getRecurringTaskProgress(),
    enabled: !!accessToken && hasPremiumAccess,
    retry: shouldRetryApiQuery,
  });

  const historyMonthQueries = useQueries({
    queries: historyMonths.map(month => ({
      queryKey: historyMonthQueryKey(accessToken, month, calendarDate),
      queryFn: () => authApi.getHistory({ month }),
      enabled: !!accessToken && hasPremiumAccess,
      retry: shouldRetryApiQuery,
    })),
  });

  const historyDaysByDate = useMemo(() => {
    if (!hasPremiumAccess) {
      return new Map();
    }

    const days = historyMonthQueries.flatMap(
      query =>
        resolveHistoryResponseForDisplay({
          data: query.data,
          calendarDate,
          dataUpdatedAt: query.dataUpdatedAt,
        })?.days ?? [],
    );
    return indexHistoryDaysByDate(days);
  }, [calendarDate, hasPremiumAccess, historyMonthQueries]);

  const masteryLevelsQuery = useQuery({
    queryKey: ['mastery-levels'],
    queryFn: () => authApi.getMasteryLevels(),
    staleTime: 1000 * 60 * 30,
  });

  const tasksPremiumLocked =
    tasksQuery.isError && isApiPremiumRequiredError(tasksQuery.error);
  const progressPremiumLocked =
    progressQuery.isError && isApiPremiumRequiredError(progressQuery.error);
  const isPremiumPreview = shouldShowRecurringPremiumPreview({
    subscriptionReady,
    hasPremiumAccess,
    tasksPremiumLocked,
    progressPremiumLocked,
  });

  const displayTasks = tasksQuery.data ?? [];
  const doneTasksToday = displayTasks.filter(
    task => task.status === RecurringTaskStatus.Done,
  ).length;
  const displayProgress = isPremiumPreview
    ? DEFAULT_RECURRING_PROGRESS
    : normalizeRecurringProgress(progressQuery.data);
  const masteryLevels = useMemo(
    () => masteryLevelsQuery.data ?? [],
    [masteryLevelsQuery.data],
  );

  const levelProgress = useMemo(
    () =>
      computeLevelProgress(
        masteryLevels,
        displayProgress.currentStreak,
        displayProgress.currentLevel,
      ),
    [displayProgress.currentLevel, displayProgress.currentStreak, masteryLevels],
  );

  const progressIsLoading =
    !isPremiumPreview &&
    !progressPremiumLocked &&
    (progressQuery.isPending || !subscriptionReady);
  const progressFailed =
    progressQuery.isError && !progressPremiumLocked && !progressQuery.data;
  const canRenderContent = progressQuery.isSuccess || isPremiumPreview;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      <View style={[styles.hero, { height: heroHeight, width: windowWidth }]}>
        <Image
          source={heroSource}
          style={styles.heroImage}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
        />
        <View style={styles.heroLeftScrim} />
        <View style={styles.heroBottomFadeLight} />
        <View style={styles.heroBottomFadeMid} />
        <View style={styles.heroBottomFadeDeep} />

        <SafeAreaView edges={['top']} style={styles.heroSafeArea}>
          <AppBrandHeader />

          <View style={styles.heroContent}>
            {progressIsLoading ? (
              <View style={styles.loadingBlock}>
                <ActivityIndicator color={recurringTheme.accentBright} />
              </View>
            ) : progressFailed ? (
              <Text style={styles.heroErrorText}>{t('recurring.progressError')}</Text>
            ) : (
              <MasteryProfileHero
                progress={displayProgress}
                levels={masteryLevels}
              />
            )}
          </View>
        </SafeAreaView>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}
      >
        <PremiumStatusBar onOpenSubscription={onOpenSubscription} />

        {progressFailed ? (
          <Text style={styles.errorText}>{t('recurring.progressError')}</Text>
        ) : null}

        {canRenderContent && !progressIsLoading && !progressFailed ? (
          <>
            <ProgressSectionHeader label={t('progress.sectionTitle')} />
            <MasteryStatsGrid progress={displayProgress} layout="grid" />

            <ProgressSectionHeader label={t('progress.last7Days')} />
            <ProgressWeekStrip
              progress={displayProgress}
              doneTasksToday={doneTasksToday}
              totalTasksToday={displayTasks.length}
              historyDaysByDate={historyDaysByDate}
            />

            {levelProgress.nextLevel ? (
              <>
                <ProgressSectionHeader label={t('progress.nextGoal')} />
                <NextLevelGoalCard levelProgress={levelProgress} />
              </>
            ) : null}

            <ProgressSectionHeader label={t('progress.nextMilestone')} />
            <StreakRecordCard progress={displayProgress} />
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: recurringTheme.pageBg,
  },
  hero: {
    overflow: 'hidden',
    backgroundColor: recurringTheme.pageBg,
  },
  heroImage: {
    position: 'absolute',
    top: -8,
    right: -56,
    width: '118%',
    height: '115%',
    opacity: 0.72,
  },
  heroLeftScrim: {
    position: 'absolute',
    top: 44,
    left: 0,
    bottom: 0,
    width: '56%',
    backgroundColor: 'rgba(6, 9, 8, 0.22)',
  },
  heroBottomFadeLight: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 52,
    height: 48,
    backgroundColor: 'rgba(6, 9, 8, 0.16)',
  },
  heroBottomFadeMid: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 28,
    height: 40,
    backgroundColor: 'rgba(6, 9, 8, 0.36)',
  },
  heroBottomFadeDeep: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 36,
    backgroundColor: recurringTheme.pageBg,
  },
  heroSafeArea: {
    flex: 1,
    gap: 4,
  },
  heroContent: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingBottom: 6,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 12,
    gap: 8,
  },
  loadingBlock: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  errorText: {
    color: recurringTheme.fireRedBright,
    fontSize: 13,
    textAlign: 'center',
  },
  heroErrorText: {
    color: recurringTheme.fireRedBright,
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: 12,
  },
});
