import type { QueryClient } from '@tanstack/react-query';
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

const BATCH_SIZE = 2;
const MAX_PASSES = 4;

let generation = 0;
let runInFlight: Promise<void> | null = null;
let pendingAfterRun = false;
let pendingContext: ReminderOutboxSyncContext | null = null;
let deferTimer: ReturnType<typeof setTimeout> | null = null;

function yieldToUi(): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, 0));
}

/** After paint / transitions — same idea as InteractionManager, without RN type gaps. */
function runAfterUiSettles(work: () => void): () => void {
  let cancelled = false;
  deferTimer != null && clearTimeout(deferTimer);
  deferTimer = setTimeout(() => {
    deferTimer = null;
    if (!cancelled) {
      work();
    }
  }, 0);
  return () => {
    cancelled = true;
    if (deferTimer != null) {
      clearTimeout(deferTimer);
      deferTimer = null;
    }
  };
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
  if (deferTimer != null) {
    clearTimeout(deferTimer);
    deferTimer = null;
  }
}

export function isReminderCommandOutboxProcessingActive(): boolean {
  return runInFlight !== null || pendingAfterRun;
}

async function processOnePass(
  ctx: ReminderOutboxSyncContext,
  runGeneration: number,
): Promise<'done' | 'retry'> {
  const items = await fetchReminderCommandOutbox();
  if (runGeneration !== generation) {
    return 'done';
  }

  if (items.length === 0) {
    return 'done';
  }

  let needsRetryPass = false;

  for (let index = 0; index < items.length; index += 1) {
    if (runGeneration !== generation) {
      return 'done';
    }

    const item = items[index];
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
      needsRetryPass = true;
      continue;
    }

    if (runGeneration !== generation) {
      return 'done';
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
      needsRetryPass = true;
    }

    if ((index + 1) % BATCH_SIZE === 0) {
      await yieldToUi();
    }
  }

  if (needsRetryPass) {
    // Failed items stay open — another schedule will retry; don't spin here.
    return 'done';
  }

  // New entries may have landed while we processed.
  const remaining = await fetchReminderCommandOutbox();
  if (runGeneration !== generation) {
    return 'done';
  }
  return remaining.length > 0 ? 'retry' : 'done';
}

async function runReminderCommandOutboxSync(
  ctx: ReminderOutboxSyncContext,
  runGeneration: number,
): Promise<void> {
  try {
    for (let pass = 0; pass < MAX_PASSES; pass += 1) {
      if (runGeneration !== generation) {
        return;
      }
      const result = await processOnePass(ctx, runGeneration);
      if (result === 'done') {
        return;
      }
      await yieldToUi();
    }
  } catch (error) {
    if (__DEV__) {
      console.warn('[reminder-outbox] run failed', error);
    }
  }
}

/**
 * Fire-and-forget: wait for UI transitions, single-flight, coalesce bursts.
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

  if (runInFlight) {
    return;
  }

  runAfterUiSettles(() => {
    if (!pendingAfterRun || !pendingContext) {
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
        scheduleReminderCommandOutboxSync(pendingContext);
      }
    });

    runInFlight = run;
  });
}

/** Test helper — drains coalesced runs. */
export async function flushReminderCommandOutboxSync(
  ctx: ReminderOutboxSyncContext,
): Promise<void> {
  scheduleReminderCommandOutboxSync(ctx);
  await yieldToUi();
  while (runInFlight) {
    await runInFlight;
    await yieldToUi();
  }
}
