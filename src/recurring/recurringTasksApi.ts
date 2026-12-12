import type {
  CreateRecurringTaskRequest,
  RecurringTask,
  UpdateRecurringTaskRequest,
} from '@/api/generated';
import { authApi } from '@/api/authClient';
import { getRecurringTaskDeviceHeaders } from '@/device/deviceRequestHeaders';
import { withDeviceConflictRetry } from '@/device/withDeviceConflictRetry';

/** GET /recurring-tasks — per-device reminder fields; no device upsert. */
export async function getRecurringTasks(): Promise<RecurringTask[]> {
  return withDeviceConflictRetry(
    headers => authApi.getRecurringTasks(headers),
    getRecurringTaskDeviceHeaders,
    { recoverAlreadyRegistered: true },
  );
}

/** GET /recurring-tasks/{id} */
export async function getRecurringTask(
  recurringTaskId: string,
): Promise<RecurringTask> {
  return withDeviceConflictRetry(
    headers =>
      authApi.getRecurringTask({
        recurringTaskId,
        ...headers,
      }),
    getRecurringTaskDeviceHeaders,
    { recoverAlreadyRegistered: true },
  );
}

/** POST /recurring-tasks — may create/update UserDevice from headers. */
export async function createRecurringTask(
  createRecurringTaskRequest: CreateRecurringTaskRequest,
): Promise<RecurringTask> {
  return withDeviceConflictRetry(
    headers =>
      authApi.createRecurringTask({
        createRecurringTaskRequest,
        ...headers,
      }),
    getRecurringTaskDeviceHeaders,
    { recoverAlreadyRegistered: true },
  );
}

/** PATCH /recurring-tasks/{id} */
export async function updateRecurringTask(
  recurringTaskId: string,
  updateRecurringTaskRequest: UpdateRecurringTaskRequest,
): Promise<RecurringTask> {
  return withDeviceConflictRetry(
    headers =>
      authApi.updateRecurringTask({
        recurringTaskId,
        updateRecurringTaskRequest,
        ...headers,
      }),
    getRecurringTaskDeviceHeaders,
    { recoverAlreadyRegistered: true },
  );
}

/** DELETE /recurring-tasks/{id} */
export async function deleteRecurringTask(
  recurringTaskId: string,
): Promise<void> {
  return withDeviceConflictRetry(
    headers =>
      authApi.deleteRecurringTask({
        recurringTaskId,
        ...headers,
      }),
    getRecurringTaskDeviceHeaders,
    { recoverAlreadyRegistered: true },
  );
}
