import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
  type AppStateStatus,
} from 'react-native';
import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { useQueryClient } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/auth/AuthContext';
import { useLanguage } from '@/i18n/LanguageProvider';
import {
  dailyOpenTasksReminderPrefsFromUser,
  saveDailyOpenTasksReminderPrefs,
  type DailyOpenTasksReminderPrefs,
} from '@/notifications/dailyOpenTasksReminderPrefs';
import { flushDailyOpenTasksReminderSchedule } from '@/notifications/flushDailyOpenTasksReminderSchedule';
import NotificationPermissionHint from '@/notifications/NotificationPermissionHint';
import {
  DEFAULT_DAILY_OPEN_TASKS_REMINDER_TIME,
  formatNotificationTimeLabel,
  notificationTimeFromDate,
  notificationTimeToDate,
} from '@/notifications/recurringNotificationTimeUtils';
import {
  ensureRecurringReminderAlarmPermission,
  getCachedRecurringReminderAlarmPermission,
  getCachedRecurringReminderPermission,
  hasRecurringReminderAlarmPermission,
  hasRecurringReminderPermission,
  openRecurringReminderAlarmSettings,
  openRecurringReminderNotificationSettings,
  requestRecurringReminderPermission,
} from '@/notifications/recurringReminderScheduler';
import { openAndroidTimePicker } from '@/pages/recurring-tasks/openAndroidTimePicker';
import { recurringTheme } from '@/pages/recurring-tasks/recurringTheme';
import PremiumStatusBar from '@/pages/subscription/PremiumStatusBar';
import { useSubscriptionAccess } from '@/subscription/useSubscriptionAccess';
import { useCurrentUser } from '@/user/useCurrentUser';
import { getDeviceTimezone } from '@/user/deviceTimezone';
import { patchUserPreferences } from '@/user/userPreferences';

type NotificationSettingsScreenProps = {
  onBack: () => void;
  onOpenSubscription?: () => void;
};

function resolvePickerDate(notificationTime: string): Date {
  return (
    notificationTimeToDate(notificationTime) ??
    notificationTimeToDate(DEFAULT_DAILY_OPEN_TASKS_REMINDER_TIME)!
  );
}

export default function NotificationSettingsScreen({
  onBack,
  onOpenSubscription,
}: NotificationSettingsScreenProps) {
  const { language, t } = useLanguage();
  const { accessToken } = useAuth();
  const queryClient = useQueryClient();
  const currentUserQuery = useCurrentUser();
  const subscriptionQuery = useSubscriptionAccess();
  const hasPremiumAccess = subscriptionQuery.data?.hasPremiumAccess ?? false;
  const canEdit = hasPremiumAccess;
  const timeZone =
    currentUserQuery.data?.timezone?.trim() || getDeviceTimezone();

  const [prefs, setPrefs] = useState<DailyOpenTasksReminderPrefs | null>(null);
  const [showIosPicker, setShowIosPicker] = useState(false);
  const [pickerDraft, setPickerDraft] = useState(() =>
    resolvePickerDate(DEFAULT_DAILY_OPEN_TASKS_REMINDER_TIME),
  );
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(
    () => getCachedRecurringReminderPermission(),
  );
  const [alarmGranted, setAlarmGranted] = useState<boolean | null>(() =>
    getCachedRecurringReminderAlarmPermission(),
  );
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const locale =
    language === 'de'
      ? 'de-DE'
      : language === 'fr'
        ? 'fr-FR'
        : language === 'sr'
          ? 'sr-RS'
          : 'en-GB';

  const refreshPermission = useCallback(async () => {
    // Fresh OS read on mount / AppState active — stale cache hid grants from settings.
    const [granted, alarmOk] = await Promise.all([
      hasRecurringReminderPermission({ refresh: true }),
      hasRecurringReminderAlarmPermission({ refresh: true }),
    ]);
    setPermissionGranted(granted);
    setAlarmGranted(alarmOk);
    return granted;
  }, []);

  useEffect(() => {
    const user = currentUserQuery.data;
    if (!user) {
      return;
    }

    const fromUser = dailyOpenTasksReminderPrefsFromUser(user);
    setPrefs(fromUser);
    void saveDailyOpenTasksReminderPrefs(fromUser).catch(() => undefined);
  }, [
    currentUserQuery.data?.device?.notificationsEnabled,
    currentUserQuery.data?.device?.notificationTime,
  ]);

  useEffect(() => {
    void refreshPermission();
  }, [refreshPermission]);

  useEffect(() => {
    const onAppState = (next: AppStateStatus) => {
      if (next === 'active') {
        void refreshPermission();
      }
    };
    const sub = AppState.addEventListener('change', onAppState);
    return () => sub.remove();
  }, [refreshPermission]);

  async function persistAndSync(
    next: DailyOpenTasksReminderPrefs,
    options?: { requestPermission?: boolean },
  ) {
    if (!canEdit) {
      return;
    }

    const previous = prefs;
    setPrefs(next);
    setError(null);
    setIsSyncing(true);
    try {
      if (next.enabled && options?.requestPermission) {
        const alreadyGranted =
          permissionGranted === true ||
          getCachedRecurringReminderPermission() === true ||
          (await hasRecurringReminderPermission());
        const granted = alreadyGranted
          ? true
          : await requestRecurringReminderPermission();
        setPermissionGranted(granted);

        const alarmOk = await ensureRecurringReminderAlarmPermission();
        setAlarmGranted(alarmOk);
      } else if (next.enabled) {
        await refreshPermission();
      }

      // Railway + Android in parallel for speed.
      const [apiResult, nativeResult] = await Promise.allSettled([
        patchUserPreferences(queryClient, accessToken, {
          notificationEnabled: next.enabled,
          notificationTime: next.notificationTime,
        }),
        (async () => {
          await saveDailyOpenTasksReminderPrefs(next);
          await flushDailyOpenTasksReminderSchedule({
            t,
            timeZone,
            hasPremiumAccess,
            prefs: next,
          });
        })(),
      ]);

      if (apiResult.status === 'rejected') {
        if (previous) {
          setPrefs(previous);
          await saveDailyOpenTasksReminderPrefs(previous).catch(() => undefined);
          await flushDailyOpenTasksReminderSchedule({
            t,
            timeZone,
            hasPremiumAccess,
            prefs: previous,
          }).catch(() => undefined);
        }
        setError(t('profile.notifications.saveError'));
        return;
      }

      if (nativeResult.status === 'rejected') {
        setError(t('profile.notifications.saveError'));
      }
    } catch {
      if (previous) {
        setPrefs(previous);
      }
      setError(t('profile.notifications.saveError'));
    } finally {
      setIsSyncing(false);
    }
  }

  function openTimePicker() {
    if (!prefs || !canEdit) {
      return;
    }

    const initial = resolvePickerDate(prefs.notificationTime);
    if (Platform.OS === 'android') {
      openAndroidTimePicker(initial, date => {
        if (date) {
          void persistAndSync({
            ...prefs,
            notificationTime: notificationTimeFromDate(date),
          });
        }
      });
      return;
    }

    setPickerDraft(initial);
    setShowIosPicker(true);
  }

  function handleToggle(nextEnabled: boolean) {
    if (!prefs || !canEdit) {
      return;
    }

    void persistAndSync(
      {
        enabled: nextEnabled,
        notificationTime:
          prefs.notificationTime || DEFAULT_DAILY_OPEN_TASKS_REMINDER_TIME,
      },
      { requestPermission: nextEnabled },
    );
  }

  function handlePickerChange(_event: DateTimePickerEvent, date?: Date) {
    if (date) {
      setPickerDraft(date);
    }
  }

  function confirmIosPicker() {
    if (!prefs || !canEdit) {
      return;
    }

    setShowIosPicker(false);
    void persistAndSync({
      ...prefs,
      notificationTime: notificationTimeFromDate(pickerDraft),
    });
  }

  const enabled = prefs?.enabled ?? true;
  const displayTime =
    prefs?.notificationTime ?? DEFAULT_DAILY_OPEN_TASKS_REMINDER_TIME;
  const timeLabel = formatNotificationTimeLabel(displayTime, locale);
  const showPermissionHint =
    canEdit && enabled && permissionGranted === false;
  const showAlarmHint =
    canEdit &&
    enabled &&
    permissionGranted === true &&
    alarmGranted === false;
  const showEnabledHint =
    canEdit &&
    enabled &&
    permissionGranted === true &&
    alarmGranted !== false;
  const showDisabledHint = canEdit && !enabled;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={onBack} accessibilityRole="button">
          <Text style={styles.backButtonText}>← {t('common.back')}</Text>
        </Pressable>
        <Text style={styles.headerTitle}>{t('profile.accountMenu.notifications')}</Text>
        <View style={styles.headerSpacer}>
          {isSyncing ? (
            <ActivityIndicator color={recurringTheme.accent} size="small" />
          ) : null}
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <PremiumStatusBar onOpenSubscription={onOpenSubscription} />

        <Text style={styles.intro}>{t('profile.notifications.intro')}</Text>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <View style={[styles.card, !canEdit && styles.cardLocked]}>
          {!prefs ? (
            <ActivityIndicator color={recurringTheme.accent} />
          ) : (
            <>
              <View style={styles.row}>
                <Text style={styles.label} numberOfLines={2}>
                  {t('profile.notifications.reminderLabel')}
                </Text>
                <Pressable
                  style={[styles.timeChip, !canEdit && styles.controlDisabled]}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: !canEdit }}
                  accessibilityLabel={`${t('profile.notifications.timeA11y')}: ${timeLabel}`}
                  disabled={!canEdit}
                  onPress={openTimePicker}
                >
                  <Text style={styles.timeChipText} numberOfLines={1}>
                    {timeLabel}
                  </Text>
                </Pressable>
                <Switch
                  value={enabled}
                  onValueChange={handleToggle}
                  disabled={!canEdit}
                  trackColor={{
                    false: recurringTheme.cardBorder,
                    true: recurringTheme.accent,
                  }}
                  thumbColor={enabled ? recurringTheme.accentBright : '#f4f4f5'}
                />
              </View>

              <View style={styles.permissionSlot}>
                {showPermissionHint ? (
                  <NotificationPermissionHint
                    before={t('profile.notifications.permissionBefore')}
                    linkLabel={t('profile.notifications.permissionLink')}
                    after={t('profile.notifications.permissionAfter')}
                    onPress={() => {
                      void openRecurringReminderNotificationSettings();
                    }}
                  />
                ) : null}
                {showAlarmHint ? (
                  <NotificationPermissionHint
                    before={t('profile.notifications.alarmBefore')}
                    linkLabel={t('profile.notifications.alarmLink')}
                    after={t('profile.notifications.alarmAfter')}
                    onPress={() => {
                      void openRecurringReminderAlarmSettings();
                    }}
                  />
                ) : null}
                {showEnabledHint ? (
                  <View style={[styles.statusBox, styles.enabledBox]}>
                    <Text style={styles.statusText} numberOfLines={3}>
                      {t('profile.notifications.enabledHint', { time: timeLabel })}
                    </Text>
                  </View>
                ) : null}
                {showDisabledHint ? (
                  <View style={[styles.statusBox, styles.disabledBox]}>
                    <Text style={styles.statusTextMuted} numberOfLines={3}>
                      {t('profile.notifications.disabledHint')}
                    </Text>
                  </View>
                ) : null}
              </View>

              {showIosPicker && Platform.OS === 'ios' && canEdit ? (
                <View style={styles.iosPickerSheet}>
                  <DateTimePicker
                    value={pickerDraft}
                    mode="time"
                    display="spinner"
                    is24Hour
                    onChange={handlePickerChange}
                  />
                  <Pressable
                    style={styles.iosDoneButton}
                    accessibilityRole="button"
                    onPress={confirmIosPicker}
                  >
                    <Text style={styles.iosDoneText}>{t('common.done')}</Text>
                  </Pressable>
                </View>
              ) : null}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: recurringTheme.pageBg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: recurringTheme.cardBorder,
  },
  backButton: {
    minWidth: 72,
    paddingVertical: 4,
  },
  backButtonText: {
    color: recurringTheme.accentBright,
    fontSize: 14,
    fontWeight: '700',
  },
  headerTitle: {
    flex: 1,
    color: recurringTheme.textPrimary,
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },
  headerSpacer: {
    minWidth: 72,
    alignItems: 'flex-end',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
    gap: 12,
  },
  intro: {
    color: recurringTheme.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  errorText: {
    color: '#f87171',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  card: {
    borderRadius: 14,
    backgroundColor: recurringTheme.surfaceCard,
    borderWidth: 1,
    borderColor: recurringTheme.cardBorder,
    padding: 16,
    gap: 8,
  },
  cardLocked: {
    opacity: 0.55,
  },
  controlDisabled: {
    opacity: 0.7,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  label: {
    flex: 1,
    minWidth: 0,
    color: recurringTheme.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  timeChip: {
    borderWidth: 1,
    borderColor: recurringTheme.cardBorder,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minWidth: 72,
    alignItems: 'center',
    backgroundColor: recurringTheme.surfaceInset,
  },
  timeChipText: {
    color: recurringTheme.accentBright,
    fontSize: 14,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  permissionSlot: {
    minHeight: 64,
    justifyContent: 'center',
  },
  statusBox: {
    minHeight: 56,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    justifyContent: 'center',
  },
  enabledBox: {
    borderColor: recurringTheme.cardBorderAccent,
    backgroundColor: 'rgba(82, 183, 136, 0.14)',
  },
  disabledBox: {
    borderColor: recurringTheme.cardBorder,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  statusText: {
    color: recurringTheme.textPrimary,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '600',
  },
  statusTextMuted: {
    color: recurringTheme.textSecondary,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '600',
  },
  iosPickerSheet: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: recurringTheme.cardBorder,
    backgroundColor: recurringTheme.surfaceInset,
  },
  iosDoneButton: {
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: recurringTheme.cardBorder,
  },
  iosDoneText: {
    color: recurringTheme.accentBright,
    fontWeight: '800',
  },
});
