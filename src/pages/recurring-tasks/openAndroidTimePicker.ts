import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { deferReminderCommandOutboxForUi } from '@/notifications/processReminderCommandOutbox';

/**
 * Opens the system time picker after yielding a frame so Notifee/outbox work
 * cannot steal the bridge from DateTimePickerAndroid.open.
 */
export function openAndroidTimePicker(
  initial: Date,
  onComplete: (date: Date | null) => void,
): void {
  // Pause AlarmManager writes while the system sheet is up / about to open.
  deferReminderCommandOutboxForUi(5_000);

  requestAnimationFrame(() => {
    setTimeout(() => {
      DateTimePickerAndroid.open({
        value: initial,
        mode: 'time',
        is24Hour: true,
        onChange: (event, selectedDate) => {
          if (event.type === 'dismissed' || !selectedDate) {
            onComplete(null);
            return;
          }

          onComplete(selectedDate);
        },
      });
    }, 0);
  });
}
