import type { HistoryResponse } from '@/api/generated/models/HistoryResponse';
import { formatApiCalendarDate } from '@/utils/historyCalendar';

export function isHistoryResponseForCalendarDate(
  data: HistoryResponse | undefined,
  calendarDate: string,
): boolean {
  if (!data) {
    return false;
  }

  return formatApiCalendarDate(data.today) === calendarDate;
}

/**
 * A response fetched this recently is trusted even if the server's "today"
 * disagrees with the client's calendar date (e.g. right after a timezone
 * change, or a stale Hermes offset). Hiding it left a silently blank calendar.
 */
export const HISTORY_FRESH_RESPONSE_MS = 2 * 60_000;

/**
 * Which history payload to render for `calendarDate`:
 * - matches the client's today → use it
 * - server is ahead of the client → use it (server is authoritative)
 * - server is behind: use it only when freshly fetched; an old cached payload
 *   from before midnight is dropped (and refetched via the query key).
 */
export function resolveHistoryResponseForDisplay(options: {
  data: HistoryResponse | undefined;
  calendarDate: string;
  dataUpdatedAt: number;
  nowMs?: number;
}): HistoryResponse | undefined {
  const { data, calendarDate, dataUpdatedAt, nowMs = Date.now() } = options;
  if (!data) {
    return undefined;
  }

  const serverToday = formatApiCalendarDate(data.today);
  if (serverToday >= calendarDate) {
    return data;
  }

  const isFresh =
    dataUpdatedAt > 0 && nowMs - dataUpdatedAt <= HISTORY_FRESH_RESPONSE_MS;
  return isFresh ? data : undefined;
}
