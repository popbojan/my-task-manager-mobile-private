import type {
  LoginRequest,
  LoginResponse,
  OTPRequest,
  RequestOtp200Response,
} from '@/api/generated';
import { authApi, authRequestInit } from '@/api/authClient';
import { resolveAlreadyRegisteredRetryHeaders } from '@/device/deviceAlreadyRegistered';
import { getAuthDeviceHeaders } from '@/device/deviceRequestHeaders';
import { rotateDeviceId } from '@/device/deviceId';
import {
  getApiErrorCode,
  isApiConflictError,
} from '@/utils/apiError';

const DEVICE_CONFLICT_CODES = new Set([
  'DEVICE_PLATFORM_MISMATCH',
  'DEVICE_MODEL_MISMATCH',
]);

export async function isAuthDeviceConflictError(
  error: unknown,
): Promise<boolean> {
  if (!isApiConflictError(error)) {
    return false;
  }

  const code = await getApiErrorCode(error);
  return code != null && DEVICE_CONFLICT_CODES.has(code);
}

/**
 * request-otp with one retry on a device conflict (spec 1.17.20):
 * - DEVICE_PLATFORM_MISMATCH / DEVICE_MODEL_MISMATCH: rotate the installation
 *   UUID, persist, retry once.
 * - DEVICE_ALREADY_REGISTERED: adopt the backend deviceId, persist, retry the
 *   same request once (only X-Device-Id changes). A failing retry is rethrown.
 */
export async function requestOtpWithDeviceConflictRetry(
  oTPRequest: OTPRequest,
): Promise<RequestOtp200Response> {
  const deviceHeaders = await getAuthDeviceHeaders();
  try {
    return await authApi.requestOtp({
      oTPRequest,
      ...deviceHeaders,
    });
  } catch (error) {
    const adoptedHeaders = await resolveAlreadyRegisteredRetryHeaders(
      error,
      deviceHeaders,
    );
    if (adoptedHeaders) {
      return authApi.requestOtp({
        oTPRequest,
        ...adoptedHeaders,
      });
    }

    if (!(await isAuthDeviceConflictError(error))) {
      throw error;
    }

    await rotateDeviceId();
    const retryHeaders = await getAuthDeviceHeaders();
    return authApi.requestOtp({
      oTPRequest,
      ...retryHeaders,
    });
  }
}

/**
 * login-with-otp with one retry on a device conflict (same rules as request-otp).
 * OTP is not consumed on conflict, so the same OTP may be retried.
 */
export async function loginWithOtpWithDeviceConflictRetry(
  loginRequest: LoginRequest,
): Promise<LoginResponse> {
  const deviceHeaders = await getAuthDeviceHeaders();
  try {
    return await authApi.loginWithOtp(
      {
        loginRequest,
        ...deviceHeaders,
      },
      authRequestInit,
    );
  } catch (error) {
    const adoptedHeaders = await resolveAlreadyRegisteredRetryHeaders(
      error,
      deviceHeaders,
    );
    if (adoptedHeaders) {
      return authApi.loginWithOtp(
        {
          loginRequest,
          ...adoptedHeaders,
        },
        authRequestInit,
      );
    }

    if (!(await isAuthDeviceConflictError(error))) {
      throw error;
    }

    await rotateDeviceId();
    const retryHeaders = await getAuthDeviceHeaders();
    return authApi.loginWithOtp(
      {
        loginRequest,
        ...retryHeaders,
      },
      authRequestInit,
    );
  }
}
