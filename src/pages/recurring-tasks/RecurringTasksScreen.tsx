import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  RecurringTaskStatus,
  type RecurringTask,
} from '@/api/generated';
import { authApi } from '@/api/authClient';
import { useAuth } from '@/auth/AuthContext';
import {
  deleteRecurringTask,
  getRecurringTasks,
  updateRecurringTask,
} from '@/recurring/recurringTasksApi';
import { useLanguage } from '@/i18n/LanguageProvider';
import AppBrandHeader from '@/components/AppBrandHeader';
import AllTasksCompleteCelebration from '@/pages/recurring-tasks/AllTasksCompleteCelebration';
import DeleteRecurringTaskModal from '@/pages/recurring-tasks/DeleteRecurringTaskModal';
import FocusReminderCard from '@/pages/recurring-tasks/FocusReminderCard';
import MasteryProfileHero, {
  MasteryStatsGrid,
} from '@/pages/recurring-tasks/MasteryProfileHero';
import { PlusIcon } from '@/pages/recurring-tasks/premium/TabIcons';
import RecurringTaskCard from '@/pages/recurring-tasks/RecurringTaskCard';
import {
  getNextRecurringToggleStatus,
  sortTasksStable,
} from '@/pages/recurring-tasks/recurringBoardConfig';
import { premiumType, recurringTheme } from '@/pages/recurring-tasks/recurringTheme';
import TodaySummaryCard from '@/pages/recurring-tasks/TodaySummaryCard';
import PremiumUpsellModal from '@/pages/subscription/PremiumUpsellModal';
import PremiumStatusBar from '@/pages/subscription/PremiumStatusBar';
import {
  shouldBlockRecurringPremiumInteraction,
  shouldShowRecurringPremiumPreview,
} from '@/recurring/recurringPremiumGate';
import { useSubscriptionAccess } from '@/subscription/useSubscriptionAccess';
import {
  isApiConflictError,
  isApiPremiumRequiredError,
  shouldRetryApiQuery,
} from '@/utils/apiError';
import { useOptimisticTaskStatusSync } from '@/task-status/useOptimisticTaskStatusSync';
import {
  DEFAULT_RECURRING_PROGRESS,
  normalizeRecurringProgress,
} from '@/utils/recurringProgress';
import {
  createPremiumPreviewTasks,
  isPremiumPreviewTask,
} from '@/utils/recurringPremiumPreview';
import { getDeviceTimezone } from '@/user/deviceTimezone';
import { handleDailyResetRequired } from '@/recurring/dailyResetRequired';
import { deferReminderCommandOutboxForUi } from '@/notifications/processReminderCommandOutbox';
import { scheduleReminderOutboxAfterChange } from '@/notifications/scheduleReminderOutboxAfterChange';
import {
  recurringTaskProgressQueryKey,
  recurringTasksQueryKey,
  invalidateRecurringQueries,
} from '@/recurring/recurringQueryKeys';
import { useRefetchRecurringOnTabFocus } from '@/recurring/useRefetchRecurringOnTabFocus';
import { useAppRefresh } from '@/refresh/useAppRefresh';
import { useRefreshControl } from '@/refresh/useRefreshControl';
import OnboardingEmptyState from '@/onboarding/OnboardingEmptyState';
import { useCurrentUser } from '@/user/useCurrentUser';

const heroSource = require('@/assets/images/recurring-hero-boxing.jpg');

function sortTasksForList(tasks: RecurringTask[]): RecurringTask[] {
  return sortTasksStable(tasks);
}

type RecurringTasksScreenProps = {
  isActive?: boolean;
  onOpenCreateTask: () => void;
  onOpenEditTask: (taskId: string) => void;
  onOpenSubscription?: () => void;
};

export default function RecurringTasksScreen({
  isActive = true,
  onOpenCreateTask,
  onOpenEditTask,
  onOpenSubscription,
}: RecurringTasksScreenProps) {
  const { height: windowHeight, width: windowWidth } = useWindowDimensions();
  const heroHeight = Math.min(
    Math.max(Math.round(windowHeight * 0.21), 175),
    198,
  );
  const { t } = useLanguage();
  const { accessToken } = useAuth();
  const currentUserQuery = useCurrentUser();
  const queryClient = useQueryClient();
  const { refreshing, onRefresh } = useAppRefresh('today');
  const refreshControl = useRefreshControl({ refreshing, onRefresh });
  const subscriptionQuery = useSubscriptionAccess();
  const hasPremiumAccess = subscriptionQuery.data?.hasPremiumAccess ?? false;
  const subscriptionReady =
    !subscriptionQuery.isLoading && subscriptionQuery.isFetched;

  useRefetchRecurringOnTabFocus(isActive, accessToken, hasPremiumAccess);

  const [deleteModal, setDeleteModal] = useState<{
    visible: boolean;
    task: RecurringTask | null;
  }>({ visible: false, task: null });
  const [listViewportHeight, setListViewportHeight] = useState(0);
  const [listContentHeight, setListContentHeight] = useState(0);
  const [celebrationVisible, setCelebrationVisible] = useState(false);
  const [isPremiumUpsellOpen, setIsPremiumUpsellOpen] = useState(false);
  const wasAllCompleteRef = useRef(false);
  const isInitialCompleteCheckRef = useRef(true);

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

  const masteryLevelsQuery = useQuery({
    queryKey: ['mastery-levels'],
    queryFn: () => authApi.getMasteryLevels(),
    staleTime: 1000 * 60 * 30,
  });

  const patchTaskStatus = useCallback(
    (taskId: string, status: RecurringTaskStatus) => {
      queryClient.setQueryData<RecurringTask[]>(
        recurringTasksQueryKey(accessToken),
        (old = []) =>
          old.map(task => (task.id === taskId ? { ...task, status } : task)),
      );
    },
    [accessToken, queryClient],
  );

  const patchTaskFromServer = useCallback(
    (updated: RecurringTask) => {
      queryClient.setQueryData<RecurringTask[]>(
        recurringTasksQueryKey(accessToken),
        (old = []) =>
          old.map(task => (task.id === updated.id ? updated : task)),
      );
    },
    [accessToken, queryClient],
  );

  const progressInvalidateTimeoutRef = useRef<ReturnType<
    typeof setTimeout
  > | null>(null);

  const onRecurringStatusSyncSettled = useCallback(() => {
    if (progressInvalidateTimeoutRef.current) {
      clearTimeout(progressInvalidateTimeoutRef.current);
    }

    // Debounce so rapid status taps don't refetch the hero on every toggle.
    progressInvalidateTimeoutRef.current = setTimeout(() => {
      void queryClient
        .invalidateQueries({ queryKey: ['recurring-task-progress'] })
        .catch(() => undefined);
    }, 400);
  }, [queryClient]);

  useEffect(() => {
    return () => {
      if (progressInvalidateTimeoutRef.current) {
        clearTimeout(progressInvalidateTimeoutRef.current);
      }
    };
  }, []);

  const onRecurringStatusSyncFailed = useCallback(async () => {
    await queryClient
      .invalidateQueries({ queryKey: ['recurring-tasks'] })
      .catch(() => undefined);
  }, [queryClient]);

  const { toggleStatus, taskForDisplay } = useOptimisticTaskStatusSync<
    RecurringTaskStatus,
    RecurringTask
  >({
    getNextStatus: getNextRecurringToggleStatus,
    updateStatusOnServer: async (taskId, status) => {
      try {
        return await updateRecurringTask(taskId, { status });
      } catch (error) {
        await handleDailyResetRequired({
          error,
          queryClient,
          t,
        });
        throw error;
      }
    },
    applyServerTask: patchTaskFromServer,
    applyOptimisticStatus: patchTaskStatus,
    onSyncSettled: onRecurringStatusSyncSettled,
    onSyncFailed: onRecurringStatusSyncFailed,
  });

  const [deleteErrorKind, setDeleteErrorKind] = useState<
    'done-column' | 'generic' | null
  >(null);

  const deleteTaskMutation = useMutation({
    mutationFn: (recurringTaskId: string) =>
      deleteRecurringTask(recurringTaskId),
    onMutate: () => {
      setDeleteErrorKind(null);
    },
    onSuccess: (_data, _recurringTaskId) => {
      invalidateRecurringQueries(queryClient);
      // Server queues cancel; apply locally via outbox without blocking close.
      scheduleReminderOutboxAfterChange({
        queryClient,
        accessToken,
        t,
      });
      closeDeleteModal();
    },
    onError: async error => {
      const handled = await handleDailyResetRequired({
        error,
        queryClient,
        t,
      });
      if (handled) {
        closeDeleteModal();
        return;
      }

      if (isApiConflictError(error)) {
        setDeleteErrorKind('done-column');
        return;
      }

      setDeleteErrorKind('generic');
    },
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

  const displayTasks = useMemo(
    () =>
      isPremiumPreview
        ? createPremiumPreviewTasks(
            t,
            getDeviceTimezone(),
            currentUserQuery.data?.personalFocusTaskName,
          )
        : (tasksQuery.data ?? []),
    [
      currentUserQuery.data?.personalFocusTaskName,
      isPremiumPreview,
      t,
      tasksQuery.data,
    ],
  );
  const sortedTasks = useMemo(
    () => sortTasksForList(displayTasks),
    [displayTasks],
  );
  const doneTasks = displayTasks.filter(
    task => task.status === RecurringTaskStatus.Done,
  ).length;
  const dailyTaskCount = displayTasks.length;
  const allDailyTasksComplete =
    dailyTaskCount > 0 && doneTasks === dailyTaskCount;

  const displayProgress = isPremiumPreview
    ? DEFAULT_RECURRING_PROGRESS
    : normalizeRecurringProgress(progressQuery.data);
  const masteryLevels = masteryLevelsQuery.data ?? [];
  const tasksAreLoading =
    !isPremiumPreview &&
    !tasksPremiumLocked &&
    (tasksQuery.isPending || !subscriptionReady);
  const tasksFailed = tasksQuery.isError && !tasksPremiumLocked;
  const progressIsLoading =
    !isPremiumPreview &&
    !progressPremiumLocked &&
    (progressQuery.isPending || !subscriptionReady);
  const progressFailed =
    progressQuery.isError && !progressPremiumLocked && !progressQuery.data;
  const canManageRecurringTasks =
    subscriptionReady && hasPremiumAccess && tasksQuery.isSuccess && !isPremiumPreview;
  const canRenderBoard = tasksQuery.isSuccess || isPremiumPreview;
  const showAddTaskFab = canRenderBoard && (canManageRecurringTasks || isPremiumPreview);
  const listScrollEnabled =
    listViewportHeight === 0 || listContentHeight > listViewportHeight + 1;

  useEffect(() => {
    if (isInitialCompleteCheckRef.current) {
      isInitialCompleteCheckRef.current = false;
      wasAllCompleteRef.current = allDailyTasksComplete;
      return;
    }

    if (allDailyTasksComplete && dailyTaskCount > 0 && !wasAllCompleteRef.current) {
      setCelebrationVisible(true);
    }

    wasAllCompleteRef.current = allDailyTasksComplete;
  }, [allDailyTasksComplete, dailyTaskCount]);

  const deleteErrorMessage = useMemo(() => {
    if (deleteErrorKind === 'done-column') {
      return t('recurring.deleteErrorDoneColumn', {
        column: t('recurring.status.done'),
      });
    }

    if (deleteErrorKind === 'generic') {
      return t('recurring.deleteError');
    }

    return null;
  }, [deleteErrorKind, t]);

  function openPremiumUpsell() {
    setIsPremiumUpsellOpen(true);
  }

  function closePremiumUpsell() {
    setIsPremiumUpsellOpen(false);
  }

  function guardPremiumInteraction(): boolean {
    const blocked = shouldBlockRecurringPremiumInteraction({
      hasPremiumAccess,
      isPremiumPreview,
      subscriptionReady,
    });

    if (!blocked) {
      return false;
    }

    openPremiumUpsell();
    return true;
  }

  function openCreateModal() {
    if (guardPremiumInteraction()) {
      return;
    }

    deferReminderCommandOutboxForUi(3_000);
    onOpenCreateTask();
  }

  function openEditModal(taskId: string) {
    if (isPremiumPreviewTask(taskId) || guardPremiumInteraction()) {
      return;
    }

    deferReminderCommandOutboxForUi(3_000);
    onOpenEditTask(taskId);
  }

  function openDeleteModal(task: RecurringTask) {
    if (isPremiumPreviewTask(task.id) || guardPremiumInteraction()) {
      return;
    }

    setDeleteModal({ visible: true, task });
  }

  function closeDeleteModal() {
    setDeleteModal({ visible: false, task: null });
    setDeleteErrorKind(null);
    deleteTaskMutation.reset();
  }

  function confirmDeleteTask() {
    if (!deleteModal.task || deleteTaskMutation.isPending) {
      return;
    }

    deleteTaskMutation.mutate(deleteModal.task.id);
  }

  function handlePreviewTaskPress() {
    guardPremiumInteraction();
  }

  function handleToggleStatus(taskId: string) {
    if (isPremiumPreviewTask(taskId) || guardPremiumInteraction()) {
      return;
    }

    // Push Notifee outbox away from this gesture — native AlarmManager would freeze taps.
    deferReminderCommandOutboxForUi(3_000);

    const task =
      queryClient
        .getQueryData<RecurringTask[]>(recurringTasksQueryKey(accessToken))
        ?.find(item => item.id === taskId) ??
      displayTasks.find(item => item.id === taskId);

    if (!task) {
      return;
    }

    toggleStatus(task);
  }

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

      <View style={styles.body}>
        <View style={styles.bodyFixed}>
          <PremiumStatusBar onOpenSubscription={onOpenSubscription} />

          {progressFailed ? (
            <Text style={styles.errorText}>{t('recurring.progressError')}</Text>
          ) : null}

          {!progressIsLoading && !progressFailed ? (
            <MasteryStatsGrid progress={displayProgress} />
          ) : null}

          {canRenderBoard ? (
            <TodaySummaryCard
              totalTasks={dailyTaskCount}
              doneTasks={doneTasks}
              allComplete={allDailyTasksComplete}
            />
          ) : null}

          {canRenderBoard ? (
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                {t('recurring.tasks.sectionTitle')}
              </Text>
              <View style={styles.sectionHeaderRight}>
                <View style={styles.sectionBadge}>
                  <Text style={styles.sectionBadgeText}>{dailyTaskCount}</Text>
                </View>
                {showAddTaskFab ? (
                  <Pressable
                    style={styles.addFab}
                    accessibilityLabel={t('recurring.addTaskDaily')}
                    onPress={openCreateModal}
                  >
                    <PlusIcon size={14} color="#fff" />
                  </Pressable>
                ) : null}
              </View>
            </View>
          ) : null}

          {tasksAreLoading ? (
            <View style={styles.loadingBlock}>
              <ActivityIndicator color={recurringTheme.accentBright} />
            </View>
          ) : null}

          {tasksFailed ? (
            <Text style={styles.errorText}>{t('recurring.error')}</Text>
          ) : null}
        </View>

        <FlatList
          data={canRenderBoard ? sortedTasks : []}
          keyExtractor={item => item.id}
          style={styles.taskList}
          contentContainerStyle={styles.taskListContent}
          showsVerticalScrollIndicator={false}
          scrollEnabled={listScrollEnabled}
          bounces={listScrollEnabled}
          nestedScrollEnabled
          refreshControl={refreshControl}
          onLayout={event => {
            setListViewportHeight(event.nativeEvent.layout.height);
          }}
          onContentSizeChange={(_, height) => {
            setListContentHeight(height);
          }}
          ListEmptyComponent={
            tasksAreLoading || !canRenderBoard
              ? undefined
              : () => (
                  <OnboardingEmptyState
                    titleKey="onboarding.empty.recurring.title"
                    bodyKey="onboarding.empty.recurring.body"
                    ctaKey="onboarding.empty.recurring.cta"
                    onPressCta={onOpenCreateTask}
                  />
                )
          }
          renderItem={({ item }) => (
            <RecurringTaskCard
              task={taskForDisplay(item)}
              onEdit={openEditModal}
              onDelete={openDeleteModal}
              onToggleStatus={handleToggleStatus}
              onPreviewTaskPress={handlePreviewTaskPress}
            />
          )}
          ItemSeparatorComponent={() => <View style={styles.taskSeparator} />}
          keyboardShouldPersistTaps="handled"
        />

        {canRenderBoard ? (
          <FocusReminderCard
            allTasksComplete={allDailyTasksComplete}
            hasTasks={dailyTaskCount > 0}
          />
        ) : null}
      </View>

      <DeleteRecurringTaskModal
        visible={deleteModal.visible}
        taskTitle={deleteModal.task?.title ?? null}
        taskStatus={deleteModal.task?.status ?? null}
        isPending={deleteTaskMutation.isPending}
        errorMessage={deleteErrorMessage}
        onClose={closeDeleteModal}
        onConfirm={confirmDeleteTask}
      />

      <AllTasksCompleteCelebration
        visible={celebrationVisible}
        onDismiss={() => setCelebrationVisible(false)}
      />

      <PremiumUpsellModal
        visible={isPremiumUpsellOpen}
        onClose={closePremiumUpsell}
        onOpenSubscriptionSettings={
          onOpenSubscription
            ? () => {
                closePremiumUpsell();
                onOpenSubscription();
              }
            : undefined
        }
      />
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
  body: {
    flex: 1,
    minHeight: 0,
    paddingHorizontal: 16,
    gap: 5,
    paddingBottom: 4,
  },
  bodyFixed: {
    gap: 5,
    flexShrink: 0,
    paddingTop: 6,
  },
  taskList: {
    flex: 1,
    minHeight: 0,
  },
  taskListContent: {
    flexGrow: 1,
    paddingBottom: 2,
  },
  taskSeparator: {
    height: 5,
  },
  loadingBlock: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    ...premiumType.overline,
    color: recurringTheme.accentBright,
    fontSize: 10,
  },
  sectionHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionBadge: {
    minWidth: 24,
    height: 24,
    paddingHorizontal: 7,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: recurringTheme.surfaceInset,
    borderWidth: 1,
    borderColor: recurringTheme.cardBorder,
  },
  sectionBadgeText: {
    color: recurringTheme.textSecondary,
    fontSize: 11,
    fontWeight: '800',
  },
  addFab: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: recurringTheme.accentDark,
    borderWidth: 1,
    borderColor: recurringTheme.cardBorderAccent,
    shadowColor: recurringTheme.accent,
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  emptyText: {
    color: recurringTheme.textMuted,
    fontSize: 13,
    fontStyle: 'italic',
    paddingVertical: 6,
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
