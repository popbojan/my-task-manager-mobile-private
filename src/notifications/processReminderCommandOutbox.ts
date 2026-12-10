import type { QueryClient } from '@tanstack/react-query';
import { AppState } from 'react-native';
import { OutboxRevisionMismatchErrorCodeEnum } from '@/api/generated';
import { applyReminderCommandOutboxItem } from '@/notifications/applyReminderCommandOutboxItem';
import {
  ackReminderCommandOutboxEntry,
  fetchReminderCommandOutbox,
} from '@/notifications/reminderCommandOutboxApi';
import type { TranslationKey } from '@/i18n/locales/de';
import {
  getApiErrorCode,
  isApiConflictError,
} from '@/utils/apiError';

type Translate = (
  key: TranslationKey,
  params?: Record<string, string>,
) => string;

export type ReminderOutboxSyncContext = {
  queryClient: QueryClient;
  accessToken: string;
  t: Translate;
  hasPremiumAccess: boolean;
};

const IS_JEST = Boolean(
  (globalThis as { process?: { env?: Record<string, string | undefined> } })
    .process?.env?.JEST_WORKER_ID,
);

/**
 * Idle gap before ANY native Notifee write. Also used between items so the UI
 * gets full interaction windows (status taps, open form) — AlarmManager cannot
 * be fully off-thread on RN; we can only avoid stacking it.
 */
const OUTBOX_IDLE_DEBOUNCE_MS = IS_JEST ? 0 : 1_500;
/** Short breather between queue items (the heavy JS cost was fixed at the source). */
const OUTBOX_BETWEEN_ITEMS_MS = IS_JEST ? 0 : 250;
const DEFAULT_UI_HOLD_MS = 2_500;

let generation = 0;
let runInFlight: Promise<void> | null = null;
let pendingAfterRun = false;
let pendingContext: ReminderOutboxSyncContext | null = null;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
/** Do not start Notifee writes until this timestamp. */
let uiQuietUntilMs = 0;
/** Gap before the next timer-started run (short when continuing the queue). */
let nextDebounceMs = OUTBOX_IDLE_DEBOUNCE_MS;

function delay(ms: number): Promise<void> {
  if (ms <= 0) {
    return new Promise(resolve => setTimeout(resolve, 0));
  }
  return new Promise(resolve => setTimeout(resolve, ms));
}

function yieldToUi(): Promise<void> {
  return delay(0);
}

function msUntilUiQuiet(): number {
  return Math.max(0, uiQuietUntilMs - Date.now());
}

function armDebounceTimer(): void {
  if (runInFlight || !pendingAfterRun) {
    return;
  }

  if (debounceTimer != null) {
    clearTimeout(debounceTimer);
  }

  const waitMs = Math.max(nextDebounceMs, msUntilUiQuiet());
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    startOutboxRun();
  }, waitMs);
}

/**
 * Keep Notifee / AlarmManager off the bridge while the user taps the board,
 * opens forms, or the system time picker. Safe to call often.
 */
export function deferReminderCommandOutboxForUi(
  ms: number = DEFAULT_UI_HOLD_MS,
): void {
  if (IS_JEST) {
    return;
  }

  uiQuietUntilMs = Math.max(uiQuietUntilMs, Date.now() + ms);
  if (pendingAfterRun && !runInFlight) {
    armDebounceTimer();
  }
}

async function waitUntilUiAllows(shouldAbort: () => boolean): Promise<void> {
  if (IS_JEST) {
    return;
  }

  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    if (shouldAbort()) {
      return;
    }
    const remaining = msUntilUiQuiet();
    if (remaining <= 0) {
      if (AppState.currentState !== 'active') {
        await delay(150);
        continue;
      }
      return;
    }
    await delay(Math.min(250, remaining));
  }
}

async function waitUntilUiAllowsNative(runGeneration: number): Promise<void> {
  return waitUntilUiAllows(() => runGeneration !== generation);
}

/**
 * Same UI-quiet gate as the outbox, for other background Notifee work
 * (device-id reminder reconcile). Resolves when the UI is idle + app active
 * (or after 30 s / when `isCancelled` flips); then yields one tick.
 */
export async function waitForReminderNativeWindow(
  isCancelled: () => boolean,
): Promise<void> {
  await waitUntilUiAllows(isCancelled);
  await yieldToUi();
}

async function isOutboxRevisionMismatch(error: unknown): Promise<boolean> {
  if (!isApiConflictError(error)) {
    return false;
  }
  const code = await getApiErrorCode(error);
  return code === OutboxRevisionMismatchErrorCodeEnum.OutboxRevisionMismatch;
}

/**
 * Stop in-flight / coalesced outbox work (logout / account switch).
 * In-flight apply may finish locally but will not ack after stop.
 */
export function stopReminderCommandOutboxProcessing(): void {
  generation += 1;
  pendingAfterRun = false;
  pendingContext = null;
  uiQuietUntilMs = 0;
  if (debounceTimer != null) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }
}

export function isReminderCommandOutboxProcessingActive(): boolean {
  return runInFlight !== null || pendingAfterRun || debounceTimer != null;
}

/**
 * Process exactly one outbox entry, then stop so the next entry waits for a
 * fresh idle debounce — never drain the whole queue in one native burst.
 */
async function processSingleOutboxItem(
  ctx: ReminderOutboxSyncContext,
  runGeneration: number,
): Promise<'idle' | 'more' | 'retry'> {
  await waitUntilUiAllowsNative(runGeneration);
  if (runGeneration !== generation) {
    return 'idle';
  }

  const items = await fetchReminderCommandOutbox();
  if (runGeneration !== generation) {
    return 'idle';
  }
  if (items.length === 0) {
    return 'idle';
  }

  const item = items[0];

  await waitUntilUiAllowsNative(runGeneration);
  if (runGeneration !== generation) {
    return 'idle';
  }

  try {
    await applyReminderCommandOutboxItem(item, ctx);
  } catch (error) {
    if (__DEV__) {
      console.warn(
        '[reminder-outbox] apply failed; leave open for retry',
        item.id,
        error,
      );
    }
    // Leave open; try again after another idle window.
    return 'more';
  }

  if (runGeneration !== generation) {
    return 'idle';
  }

  await yieldToUi();
  await waitUntilUiAllowsNative(runGeneration);
  if (runGeneration !== generation) {
    return 'idle';
  }

  try {
    await ackReminderCommandOutboxEntry(item.id, item.revision);
  } catch (error) {
    if (await isOutboxRevisionMismatch(error)) {
      return 'retry';
    }
    if (__DEV__) {
      console.warn(
        '[reminder-outbox] ack failed; leave open for retry',
        item.id,
        error,
      );
    }
    return 'more';
  }

  await yieldToUi();
  const remaining = await fetchReminderCommandOutbox();
  if (runGeneration !== generation) {
    return 'idle';
  }
  return remaining.length > 0 ? 'more' : 'idle';
}

async function runReminderCommandOutboxSync(
  ctx: ReminderOutboxSyncContext,
  runGeneration: number,
): Promise<void> {
  try {
    // At most one revision-mismatch retry in this short run.
    for (let attempt = 0; attempt < 2; attempt += 1) {
      if (runGeneration !== generation) {
        return;
      }
      const result = await processSingleOutboxItem(ctx, runGeneration);
      if (result === 'retry') {
        continue;
      }
      if (result === 'more') {
        // Continue with the next entry after a short breather (UI quiet windows still apply).
        pendingAfterRun = true;
        nextDebounceMs = OUTBOX_BETWEEN_ITEMS_MS;
      }
      return;
    }
  } catch (error) {
    if (__DEV__) {
      console.warn('[reminder-outbox] run failed', error);
    }
  }
}

function startOutboxRun(): void {
  if (runInFlight || !pendingAfterRun || !pendingContext) {
    return;
  }

  if (msUntilUiQuiet() > 0) {
    armDebounceTimer();
    return;
  }

  const ctxForRun = pendingContext;
  pendingAfterRun = false;
  const runGeneration = generation;

  const run = (async () => {
    await yieldToUi();
    if (runGeneration !== generation) {
      return;
    }
    await runReminderCommandOutboxSync(ctxForRun, runGeneration);
  })().finally(() => {
    if (runInFlight === run) {
      runInFlight = null;
    }
    if (pendingAfterRun && pendingContext && generation === runGeneration) {
      armDebounceTimer();
    }
  });

  runInFlight = run;
}

/**
 * Fire-and-forget: debounce until UI is idle, one native item per idle window.
 * Never await from save / navigation / modal close paths.
 */
export function scheduleReminderCommandOutboxSync(
  ctx: ReminderOutboxSyncContext,
): void {
  if (!ctx.accessToken) {
    return;
  }

  pendingContext = ctx;
  pendingAfterRun = true;
  nextDebounceMs = OUTBOX_IDLE_DEBOUNCE_MS;

  if (runInFlight) {
    return;
  }

  armDebounceTimer();
}

/** Test helper — drains coalesced runs (may take several idle cycles). */
export async function flushReminderCommandOutboxSync(
  ctx: ReminderOutboxSyncContext,
): Promise<void> {
  scheduleReminderCommandOutboxSync(ctx);
  await yieldToUi();
  await yieldToUi();
  let guard = 0;
  while (
    (runInFlight || debounceTimer != null || pendingAfterRun) &&
    guard < 50
  ) {
    guard += 1;
    if (debounceTimer != null && !runInFlight) {
      await yieldToUi();
      continue;
    }
    if (runInFlight) {
      await runInFlight;
    }
    await yieldToUi();
  }
}
