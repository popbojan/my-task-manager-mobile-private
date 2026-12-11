# DefaultApi

All URIs are relative to *http://localhost*

| Method | HTTP request | Description |
|------------- | ------------- | -------------|
| [**ackReminderCommandOutbox**](DefaultApi.md#ackremindercommandoutboxoperation) | **POST** /reminder-command-outbox/{id}/ack | Acknowledge a reminder command outbox entry |
| [**createCheckoutSession**](DefaultApi.md#createcheckoutsession) | **POST** /subscriptions/checkout-session | Create a Stripe Checkout session |
| [**createCustomerPortalSession**](DefaultApi.md#createcustomerportalsession) | **POST** /subscriptions/customer-portal | Create a Stripe Customer Portal session |
| [**createRecurringTask**](DefaultApi.md#createrecurringtaskoperation) | **POST** /recurring-tasks | Create a new recurring task |
| [**createTask**](DefaultApi.md#createtaskoperation) | **POST** /tasks | Create a new task |
| [**deleteCurrentUser**](DefaultApi.md#deletecurrentuser) | **DELETE** /users/me | Permanently delete the current user\&#39;s account |
| [**deleteHistoryNote**](DefaultApi.md#deletehistorynote) | **DELETE** /history/{date}/note | Delete a daily history note |
| [**deleteRecurringTask**](DefaultApi.md#deleterecurringtask) | **DELETE** /recurring-tasks/{recurringTaskId} | Delete a recurring task |
| [**deleteTask**](DefaultApi.md#deletetask) | **DELETE** /tasks/{taskId} | Delete a task |
| [**getCurrentUser**](DefaultApi.md#getcurrentuser) | **GET** /users/me | Get current user |
| [**getCurrentUserSubscription**](DefaultApi.md#getcurrentusersubscription) | **GET** /subscriptions/me | Get current user\&#39;s subscription |
| [**getHistory**](DefaultApi.md#gethistory) | **GET** /history | Get monthly daily history for the authenticated user |
| [**getMasteryLevels**](DefaultApi.md#getmasterylevels) | **GET** /mastery-levels | Get all mastery levels |
| [**getRecurringTask**](DefaultApi.md#getrecurringtask) | **GET** /recurring-tasks/{recurringTaskId} | Get a single recurring task |
| [**getRecurringTaskProgress**](DefaultApi.md#getrecurringtaskprogress) | **GET** /recurring-task-progress | Get recurring task progress for the authenticated user |
| [**getRecurringTasks**](DefaultApi.md#getrecurringtasks) | **GET** /recurring-tasks | Get recurring tasks for the authenticated user |
| [**getReminderCommandOutbox**](DefaultApi.md#getremindercommandoutbox) | **GET** /reminder-command-outbox | List open reminder command outbox entries for the current device |
| [**getTask**](DefaultApi.md#gettask) | **GET** /tasks/{taskId} | Get a single task |
| [**getTasks**](DefaultApi.md#gettasks) | **GET** /tasks | Get tasks for the authenticated user |
| [**loginWithOtp**](DefaultApi.md#loginwithotp) | **POST** /auth/login-with-otp | Login using an email and the received OTP |
| [**logout**](DefaultApi.md#logout) | **POST** /auth/logout | Logout user and invalidate refresh token |
| [**putHistoryNote**](DefaultApi.md#puthistorynoteoperation) | **PUT** /history/{date}/note | Create or replace a daily history note |
| [**refreshAccessToken**](DefaultApi.md#refreshaccesstoken) | **POST** /auth/refresh | Refresh access token using refresh token cookie |
| [**repairHistoryDay**](DefaultApi.md#repairhistoryday) | **POST** /history/yesterday/repair | Repair yesterday\&#39;s finalized missed history day |
| [**requestOtp**](DefaultApi.md#requestotp) | **POST** /auth/request-otp | Request a one-time password via email |
| [**updateRecurringTask**](DefaultApi.md#updaterecurringtaskoperation) | **PATCH** /recurring-tasks/{recurringTaskId} | Update a recurring task |
| [**updateTask**](DefaultApi.md#updatetaskoperation) | **PATCH** /tasks/{taskId} | Update a task |
| [**updateUserPreferences**](DefaultApi.md#updateuserpreferencesoperation) | **PATCH** /users/me/preferences | Update current user\&#39;s preferences |



## ackReminderCommandOutbox

> ackReminderCommandOutbox(id, xDeviceId, xDevicePlatform, ackReminderCommandOutboxRequest)

Acknowledge a reminder command outbox entry

Confirms a reminder-command outbox entry for the authenticated user and the device from X-Device-Id / X-Device-Platform after successful local execution. For upsert, apply current task/device settings locally; for cancel, remove by notificationId. Removes the entry only when body.revision matches the open entry. A stale revision must not remove a newer open entry (409 OUTBOX_REVISION_MISMATCH). On local failure the client must not call this endpoint; the entry stays open. Already removed entries return 204. 

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { AckReminderCommandOutboxOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new DefaultApi(config);

  const body = {
    // string | Outbox entry id.
    id: id_example,
    // string | Client-generated durable device identifier. Required on GET /reminder-command-outbox and POST /reminder-command-outbox/{id}/ack together with X-Device-Platform. Scopes the operation to this device; on GET, unknown or unassigned values yield an empty list. 
    xDeviceId: 6f1d2c3a-8b4e-4f91-9c0a-1e2d3f4a5b6c,
    // DevicePlatform | Client platform. Required on GET /reminder-command-outbox and POST /reminder-command-outbox/{id}/ack. Must match the stored UserDevice platform for (userId, deviceId) when the device exists (409 DEVICE_PLATFORM_MISMATCH otherwise). WEB is allowed; GET then returns [] because outbox jobs are never created for WEB targets. 
    xDevicePlatform: ANDROID,
    // AckReminderCommandOutboxRequest
    ackReminderCommandOutboxRequest: {"revision":1},
  } satisfies AckReminderCommandOutboxOperationRequest;

  try {
    const data = await api.ackReminderCommandOutbox(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **id** | `string` | Outbox entry id. | [Defaults to `undefined`] |
| **xDeviceId** | `string` | Client-generated durable device identifier. Required on GET /reminder-command-outbox and POST /reminder-command-outbox/{id}/ack together with X-Device-Platform. Scopes the operation to this device; on GET, unknown or unassigned values yield an empty list.  | [Defaults to `undefined`] |
| **xDevicePlatform** | `DevicePlatform` | Client platform. Required on GET /reminder-command-outbox and POST /reminder-command-outbox/{id}/ack. Must match the stored UserDevice platform for (userId, deviceId) when the device exists (409 DEVICE_PLATFORM_MISMATCH otherwise). WEB is allowed; GET then returns [] because outbox jobs are never created for WEB targets.  | [Defaults to `undefined`] [Enum: WEB, ANDROID, IOS] |
| **ackReminderCommandOutboxRequest** | [AckReminderCommandOutboxRequest](AckReminderCommandOutboxRequest.md) |  | |

### Return type

`void` (Empty response body)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **204** | Entry acknowledged and removed, or already absent for this user and device.  |  -  |
| **400** | Bad Request — missing/invalid device headers, missing body, or invalid revision.  |  -  |
| **401** | Unauthorized — missing or invalid bearer authentication. |  -  |
| **404** | Outbox entry not found for this user and device (id exists only for another device, or is not owned by the user).  |  -  |
| **409** | DEVICE_PLATFORM_MISMATCH when the stored platform differs, or OUTBOX_REVISION_MISMATCH when body.revision is stale; the newer entry remains.  |  -  |
| **500** | Internal Server Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## createCheckoutSession

> CheckoutSession createCheckoutSession()

Create a Stripe Checkout session

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { CreateCheckoutSessionRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new DefaultApi(config);

  try {
    const data = await api.createCheckoutSession();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**CheckoutSession**](CheckoutSession.md)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | Checkout session created successfully. |  -  |
| **401** | Authentication required. |  -  |
| **500** | Internal server error. |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## createCustomerPortalSession

> CustomerPortalSession createCustomerPortalSession()

Create a Stripe Customer Portal session

Creates a Stripe Customer Portal session for the authenticated user. The portal allows the user to manage or cancel their subscription, update their payment method, and view invoices. 

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { CreateCustomerPortalSessionRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new DefaultApi(config);

  try {
    const data = await api.createCustomerPortalSession();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**CustomerPortalSession**](CustomerPortalSession.md)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | Customer Portal session created successfully |  -  |
| **400** | No Stripe customer exists for the authenticated user |  -  |
| **401** | Authentication required |  -  |
| **500** | Internal server error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## createRecurringTask

> RecurringTask createRecurringTask(xDeviceId, xDevicePlatform, createRecurringTaskRequest, xAppVersion, xDeviceManufacturer, xDeviceModel, xDeviceOSName, xDeviceOSVersion, xDeviceBrowserName, xDeviceBrowserVersion, xDeviceAndroidId)

Create a new recurring task

Creates a new daily recurring task. Device-header rules match PATCH /users/me/preferences: X-Device-Id and X-Device-Platform are required; X-Device-Model is required for ANDROID/IOS and optional for WEB; X-Device-Android-Id and other device metadata may be sent when known (omit unknowns). A missing device for (userId, deviceId) is created; an existing device is updated per metadata rules (omitted optionals do not overwrite). Device change and task creation are atomic. Reminder settings in the body apply only to this task on the current device; shared task data is cross-device. Creating with reminder enabled queues upsert for that device when its platform is ANDROID or IOS (ReminderCommandOutboxItem); WEB targets never receive outbox entries. Conflicts: 409 DEVICE_PLATFORM_MISMATCH, DEVICE_MODEL_MISMATCH, or DEVICE_ALREADY_REGISTERED (same rules as request-otp / preferences; the latter includes the existing deviceId). On any of these conflicts, no device, task, or outbox changes are applied. For DEVICE_PLATFORM_MISMATCH or DEVICE_MODEL_MISMATCH, the client generates and persists a new installation UUID, then retries once. Only for DEVICE_ALREADY_REGISTERED does the client adopt the backend-returned deviceId, persist it as X-Device-Id, and retry this request once. WEB does not support reminders: notificationEnabled true or a non-empty notificationTime yields 400 WEB_REMINDERS_NOT_SUPPORTED and rejects the entire request with no partial changes. Omitted reminder fields, false, and null remain allowed. WEB responses return notificationEnabled false and notificationTime null. 

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { CreateRecurringTaskOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new DefaultApi(config);

  const body = {
    // string | Client-generated durable device identifier. Required on every PATCH /users/me/preferences call and on recurring-task GET/POST/PATCH/ DELETE. On preferences and recurring-task writes, identifies the device for create-or-update on (userId, deviceId); transmitted device headers are stored on that UserDevice. On recurring-task GET, provides device context for reminder fields only and does not create or update devices. 
    xDeviceId: 6f1d2c3a-8b4e-4f91-9c0a-1e2d3f4a5b6c,
    // DevicePlatform | Client platform. Required on every PATCH /users/me/preferences call and on recurring-task GET/POST/PATCH/DELETE. Must match a stored platform for (userId, deviceId) when the device already exists (409 DEVICE_PLATFORM_MISMATCH otherwise). For ANDROID or IOS, X-Device-Model is also required (400 if missing). 
    xDevicePlatform: ANDROID,
    // CreateRecurringTaskRequest
    createRecurringTaskRequest: ...,
    // string | Optional app or web client version (e.g. semver). Updates only UserDevice.appVersion. Used on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored appVersion; a newly created device without this header has appVersion null. Clients omit this header when unknown.  (optional)
    xAppVersion: 1.4.0,
    // string | Optional device manufacturer. Updates UserDevice.manufacturer on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored manufacturer; a newly created device without this header has manufacturer null. Clients omit this header when unknown.  (optional)
    xDeviceManufacturer: Apple,
    // string | Device model. Formally optional. Required for ANDROID and IOS (backend validates; 400 if missing) on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task GET/POST/PATCH/DELETE when those platforms are used. Optional for WEB and allowed together with other WEB device metadata. On preferences and recurring-task writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, used for validation only and not persisted. Omitted values do not overwrite a stored model; a newly created device without this header has model null. A previously unknown stored model may be set later. Clients omit this header when unknown.  (optional)
    xDeviceModel: iPhone 15,
    // string | Optional OS name. Updates UserDevice.osName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. Allowed for WEB, ANDROID and IOS. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored osName; a newly created device without this header has osName null. Clients omit this header when unknown.  (optional)
    xDeviceOSName: iOS,
    // string | Optional OS version. Updates UserDevice.osVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored osVersion; a newly created device without this header has osVersion null. Clients omit this header when unknown.  (optional)
    xDeviceOSVersion: 17.4,
    // string | Optional browser name. Updates UserDevice.browserName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserName; a newly created device without this header has browserName null.  (optional)
    xDeviceBrowserName: Chrome,
    // string | Optional browser version. Updates UserDevice.browserVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserVersion; a newly created device without this header has browserVersion null.  (optional)
    xDeviceBrowserVersion: 131.0.6778.86,
    // string | Optional Android ID for re-recognition. Android clients send it only when available; WEB and iOS omit it. Value is the SHA-256 digest of the Android ID after lowercasing and UTF-8 encoding, as a 64-character lowercase hex string. Never send the raw Android ID. Without this header, device management continues via deviceId only. Recognition key is (userId, platform, androidId); manufacturer and model are not part of that key. When that combination already exists with a different deviceId, every endpoint that accepts this header returns 409 DEVICE_ALREADY_REGISTERED with the existing deviceId, applies no partial changes, and does not send an OTP when applicable. Unlike platform/model mismatch (where the client generates a new installation UUID), only this conflict requires the client to adopt the backend-returned deviceId, persist it as X-Device-Id, and retry the same request once. Existing devices without an androidId hash may receive it when the device association matches. The value is a re-recognition signal, not an authentication proof. Existing device ids are returned in this conflict by design, including before OTP verification on request-otp.  (optional)
    xDeviceAndroidId: a7ffc6f8bf1ed76651c14756a061d662f580ff4de43b49fa82d80a4b80f8434a,
  } satisfies CreateRecurringTaskOperationRequest;

  try {
    const data = await api.createRecurringTask(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **xDeviceId** | `string` | Client-generated durable device identifier. Required on every PATCH /users/me/preferences call and on recurring-task GET/POST/PATCH/ DELETE. On preferences and recurring-task writes, identifies the device for create-or-update on (userId, deviceId); transmitted device headers are stored on that UserDevice. On recurring-task GET, provides device context for reminder fields only and does not create or update devices.  | [Defaults to `undefined`] |
| **xDevicePlatform** | `DevicePlatform` | Client platform. Required on every PATCH /users/me/preferences call and on recurring-task GET/POST/PATCH/DELETE. Must match a stored platform for (userId, deviceId) when the device already exists (409 DEVICE_PLATFORM_MISMATCH otherwise). For ANDROID or IOS, X-Device-Model is also required (400 if missing).  | [Defaults to `undefined`] [Enum: WEB, ANDROID, IOS] |
| **createRecurringTaskRequest** | [CreateRecurringTaskRequest](CreateRecurringTaskRequest.md) |  | |
| **xAppVersion** | `string` | Optional app or web client version (e.g. semver). Updates only UserDevice.appVersion. Used on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored appVersion; a newly created device without this header has appVersion null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceManufacturer** | `string` | Optional device manufacturer. Updates UserDevice.manufacturer on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored manufacturer; a newly created device without this header has manufacturer null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceModel** | `string` | Device model. Formally optional. Required for ANDROID and IOS (backend validates; 400 if missing) on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task GET/POST/PATCH/DELETE when those platforms are used. Optional for WEB and allowed together with other WEB device metadata. On preferences and recurring-task writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, used for validation only and not persisted. Omitted values do not overwrite a stored model; a newly created device without this header has model null. A previously unknown stored model may be set later. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceOSName** | `string` | Optional OS name. Updates UserDevice.osName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. Allowed for WEB, ANDROID and IOS. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored osName; a newly created device without this header has osName null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceOSVersion** | `string` | Optional OS version. Updates UserDevice.osVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored osVersion; a newly created device without this header has osVersion null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceBrowserName** | `string` | Optional browser name. Updates UserDevice.browserName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserName; a newly created device without this header has browserName null.  | [Optional] [Defaults to `undefined`] |
| **xDeviceBrowserVersion** | `string` | Optional browser version. Updates UserDevice.browserVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserVersion; a newly created device without this header has browserVersion null.  | [Optional] [Defaults to `undefined`] |
| **xDeviceAndroidId** | `string` | Optional Android ID for re-recognition. Android clients send it only when available; WEB and iOS omit it. Value is the SHA-256 digest of the Android ID after lowercasing and UTF-8 encoding, as a 64-character lowercase hex string. Never send the raw Android ID. Without this header, device management continues via deviceId only. Recognition key is (userId, platform, androidId); manufacturer and model are not part of that key. When that combination already exists with a different deviceId, every endpoint that accepts this header returns 409 DEVICE_ALREADY_REGISTERED with the existing deviceId, applies no partial changes, and does not send an OTP when applicable. Unlike platform/model mismatch (where the client generates a new installation UUID), only this conflict requires the client to adopt the backend-returned deviceId, persist it as X-Device-Id, and retry the same request once. Existing devices without an androidId hash may receive it when the device association matches. The value is a re-recognition signal, not an authentication proof. Existing device ids are returned in this conflict by design, including before OTP verification on request-otp.  | [Optional] [Defaults to `undefined`] |

### Return type

[**RecurringTask**](RecurringTask.md)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **201** | Recurring task created |  -  |
| **400** | Bad Request (e.g. invalid body, missing X-Device-Id or X-Device-Platform, ANDROID/IOS without X-Device-Model, invalid device header value, or invalid X-Device-Android-Id format), or WEB_REMINDERS_NOT_SUPPORTED when WEB sends notificationEnabled true or a non-empty notificationTime.  |  -  |
| **401** | Unauthorized |  -  |
| **403** | Forbidden |  -  |
| **409** | Conflict on a recurring-task write (POST /recurring-tasks, PATCH|DELETE /recurring-tasks/{id}). Either a device conflict (DEVICE_PLATFORM_MISMATCH, DEVICE_MODEL_MISMATCH, or DEVICE_ALREADY_REGISTERED; same rules and client retry behavior as AuthDeviceConflict — new client-generated installation UUID for platform/model mismatch; adopt backend-returned deviceId only for DEVICE_ALREADY_REGISTERED) or DAILY_RESET_REQUIRED (same rules as DailyResetConflict). No device or task changes are applied.  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## createTask

> Task createTask(createTaskRequest)

Create a new task

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { CreateTaskOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new DefaultApi(config);

  const body = {
    // CreateTaskRequest
    createTaskRequest: ...,
  } satisfies CreateTaskOperationRequest;

  try {
    const data = await api.createTask(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **createTaskRequest** | [CreateTaskRequest](CreateTaskRequest.md) |  | |

### Return type

[**Task**](Task.md)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **201** | Task created |  -  |
| **400** | Invalid request |  -  |
| **401** | Unauthorized |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## deleteCurrentUser

> deleteCurrentUser()

Permanently delete the current user\&#39;s account

Deletes the authenticated user\&#39;s account and associated application data, including all UserDevice rows via cascade. Device headers such as X-Device-Id and X-Device-Platform are ignored: a user may have multiple devices, and deletion removes every related record. Requires explicit user confirmation in the client and recent OTP authentication. Checks all subscription providers against fresh provider data before deletion. Running subscriptions must first be canceled; subscriptions already set to cancel at period end do not block deletion. Does not cancel store subscriptions, refund purchases, or delete the user\&#39;s Google, Apple, or Stripe account. 

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { DeleteCurrentUserRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new DefaultApi(config);

  try {
    const data = await api.deleteCurrentUser();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

`void` (Empty response body)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **204** | Application account and data deleted; all sessions revoked. Any required provider cleanup is durably queued and completed with retries.  |  * Set-Cookie - Clears the refresh token cookie using its original path and domain. <br>  |
| **401** | Missing or invalid authentication, including a previously deleted account. |  -  |
| **403** | Recent OTP authentication required; code REAUTHENTICATION_REQUIRED. |  -  |
| **409** | A running subscription must first be canceled. |  -  |
| **503** | Subscription status could not be verified; code SUBSCRIPTION_VERIFICATION_UNAVAILABLE. No account data is deleted.  |  -  |
| **500** | Internal error; database deletion is rolled back. |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## deleteHistoryNote

> deleteHistoryNote(date)

Delete a daily history note

Deletes only the authenticated user\&#39;s note for this date, preserving any daily result. Returns 204 even when no note exists. After deletion, a date without a recorded result is omitted from GET /history. 

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { DeleteHistoryNoteRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new DefaultApi(config);

  const body = {
    // Date | Valid calendar date in YYYY-MM-DD format.           Past, present, and future dates are allowed,           including dates before account creation. 
    date: 2026-10-10,
  } satisfies DeleteHistoryNoteRequest;

  try {
    const data = await api.deleteHistoryNote(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **date** | `Date` | Valid calendar date in YYYY-MM-DD format.           Past, present, and future dates are allowed,           including dates before account creation.  | [Defaults to `undefined`] |

### Return type

`void` (Empty response body)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **204** | Note removed or already absent. |  -  |
| **400** | Invalid input. |  -  |
| **401** | Missing or invalid bearer authentication. |  -  |
| **409** | A new local calendar day has begun and the recurring-task daily reset was due but had not yet run (cron delay or failure). Returned by every recurring-task operation that mutates resources (POST /recurring-tasks, PATCH|DELETE /recurring-tasks/{id}), and by history write operations (POST /history/yesterday/repair, PUT|DELETE /history/{date}/note). The backend rejects the mutation without applying the requested change and returns code DAILY_RESET_REQUIRED. Clients must reload via GET /recurring-tasks, GET /recurring-tasks/{id}, GET /recurring-task-progress, and GET /history; those GETs always perform the pending manual reset when due and return the current day state. Then retry against that state.  |  -  |
| **500** | Internal Server Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## deleteRecurringTask

> deleteRecurringTask(recurringTaskId, xDeviceId, xDevicePlatform, xAppVersion, xDeviceManufacturer, xDeviceModel, xDeviceOSName, xDeviceOSVersion, xDeviceBrowserName, xDeviceBrowserVersion, xDeviceAndroidId)

Delete a recurring task

Deletes the recurring task and its reminder settings for every device. UserDevice rows themselves remain; a missing calling device is created per the existing device-header rules (same as PATCH /users/me/preferences, including optional X-Device-Android-Id). Device change and task deletion are atomic; on conflict or error, no changes are applied. Conflicts: 409 DEVICE_PLATFORM_MISMATCH, DEVICE_MODEL_MISMATCH, or DEVICE_ALREADY_REGISTERED (same rules as request-otp / preferences; the latter includes the existing deviceId). On any of these conflicts, no device, task, or outbox changes are applied. For DEVICE_PLATFORM_MISMATCH or DEVICE_MODEL_MISMATCH, the client generates and persists a new installation UUID, then retries once. Only for DEVICE_ALREADY_REGISTERED does the client adopt the backend-returned deviceId, persist it as X-Device-Id, and retry this request once. cancel is queued for every ANDROID/IOS device that had a reminder for this task (not WEB); open outbox entries for that notificationId are considered and identifiers needed for cancel remain after the task is deleted (ReminderCommandOutboxItem). A successful DELETE response confirms backend deletion, not that Android/iOS has already removed the local notifications. 

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { DeleteRecurringTaskRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new DefaultApi(config);

  const body = {
    // string
    recurringTaskId: recurringTaskId_example,
    // string | Client-generated durable device identifier. Required on every PATCH /users/me/preferences call and on recurring-task GET/POST/PATCH/ DELETE. On preferences and recurring-task writes, identifies the device for create-or-update on (userId, deviceId); transmitted device headers are stored on that UserDevice. On recurring-task GET, provides device context for reminder fields only and does not create or update devices. 
    xDeviceId: 6f1d2c3a-8b4e-4f91-9c0a-1e2d3f4a5b6c,
    // DevicePlatform | Client platform. Required on every PATCH /users/me/preferences call and on recurring-task GET/POST/PATCH/DELETE. Must match a stored platform for (userId, deviceId) when the device already exists (409 DEVICE_PLATFORM_MISMATCH otherwise). For ANDROID or IOS, X-Device-Model is also required (400 if missing). 
    xDevicePlatform: ANDROID,
    // string | Optional app or web client version (e.g. semver). Updates only UserDevice.appVersion. Used on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored appVersion; a newly created device without this header has appVersion null. Clients omit this header when unknown.  (optional)
    xAppVersion: 1.4.0,
    // string | Optional device manufacturer. Updates UserDevice.manufacturer on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored manufacturer; a newly created device without this header has manufacturer null. Clients omit this header when unknown.  (optional)
    xDeviceManufacturer: Apple,
    // string | Device model. Formally optional. Required for ANDROID and IOS (backend validates; 400 if missing) on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task GET/POST/PATCH/DELETE when those platforms are used. Optional for WEB and allowed together with other WEB device metadata. On preferences and recurring-task writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, used for validation only and not persisted. Omitted values do not overwrite a stored model; a newly created device without this header has model null. A previously unknown stored model may be set later. Clients omit this header when unknown.  (optional)
    xDeviceModel: iPhone 15,
    // string | Optional OS name. Updates UserDevice.osName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. Allowed for WEB, ANDROID and IOS. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored osName; a newly created device without this header has osName null. Clients omit this header when unknown.  (optional)
    xDeviceOSName: iOS,
    // string | Optional OS version. Updates UserDevice.osVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored osVersion; a newly created device without this header has osVersion null. Clients omit this header when unknown.  (optional)
    xDeviceOSVersion: 17.4,
    // string | Optional browser name. Updates UserDevice.browserName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserName; a newly created device without this header has browserName null.  (optional)
    xDeviceBrowserName: Chrome,
    // string | Optional browser version. Updates UserDevice.browserVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserVersion; a newly created device without this header has browserVersion null.  (optional)
    xDeviceBrowserVersion: 131.0.6778.86,
    // string | Optional Android ID for re-recognition. Android clients send it only when available; WEB and iOS omit it. Value is the SHA-256 digest of the Android ID after lowercasing and UTF-8 encoding, as a 64-character lowercase hex string. Never send the raw Android ID. Without this header, device management continues via deviceId only. Recognition key is (userId, platform, androidId); manufacturer and model are not part of that key. When that combination already exists with a different deviceId, every endpoint that accepts this header returns 409 DEVICE_ALREADY_REGISTERED with the existing deviceId, applies no partial changes, and does not send an OTP when applicable. Unlike platform/model mismatch (where the client generates a new installation UUID), only this conflict requires the client to adopt the backend-returned deviceId, persist it as X-Device-Id, and retry the same request once. Existing devices without an androidId hash may receive it when the device association matches. The value is a re-recognition signal, not an authentication proof. Existing device ids are returned in this conflict by design, including before OTP verification on request-otp.  (optional)
    xDeviceAndroidId: a7ffc6f8bf1ed76651c14756a061d662f580ff4de43b49fa82d80a4b80f8434a,
  } satisfies DeleteRecurringTaskRequest;

  try {
    const data = await api.deleteRecurringTask(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **recurringTaskId** | `string` |  | [Defaults to `undefined`] |
| **xDeviceId** | `string` | Client-generated durable device identifier. Required on every PATCH /users/me/preferences call and on recurring-task GET/POST/PATCH/ DELETE. On preferences and recurring-task writes, identifies the device for create-or-update on (userId, deviceId); transmitted device headers are stored on that UserDevice. On recurring-task GET, provides device context for reminder fields only and does not create or update devices.  | [Defaults to `undefined`] |
| **xDevicePlatform** | `DevicePlatform` | Client platform. Required on every PATCH /users/me/preferences call and on recurring-task GET/POST/PATCH/DELETE. Must match a stored platform for (userId, deviceId) when the device already exists (409 DEVICE_PLATFORM_MISMATCH otherwise). For ANDROID or IOS, X-Device-Model is also required (400 if missing).  | [Defaults to `undefined`] [Enum: WEB, ANDROID, IOS] |
| **xAppVersion** | `string` | Optional app or web client version (e.g. semver). Updates only UserDevice.appVersion. Used on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored appVersion; a newly created device without this header has appVersion null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceManufacturer** | `string` | Optional device manufacturer. Updates UserDevice.manufacturer on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored manufacturer; a newly created device without this header has manufacturer null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceModel** | `string` | Device model. Formally optional. Required for ANDROID and IOS (backend validates; 400 if missing) on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task GET/POST/PATCH/DELETE when those platforms are used. Optional for WEB and allowed together with other WEB device metadata. On preferences and recurring-task writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, used for validation only and not persisted. Omitted values do not overwrite a stored model; a newly created device without this header has model null. A previously unknown stored model may be set later. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceOSName** | `string` | Optional OS name. Updates UserDevice.osName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. Allowed for WEB, ANDROID and IOS. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored osName; a newly created device without this header has osName null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceOSVersion** | `string` | Optional OS version. Updates UserDevice.osVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored osVersion; a newly created device without this header has osVersion null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceBrowserName** | `string` | Optional browser name. Updates UserDevice.browserName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserName; a newly created device without this header has browserName null.  | [Optional] [Defaults to `undefined`] |
| **xDeviceBrowserVersion** | `string` | Optional browser version. Updates UserDevice.browserVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserVersion; a newly created device without this header has browserVersion null.  | [Optional] [Defaults to `undefined`] |
| **xDeviceAndroidId** | `string` | Optional Android ID for re-recognition. Android clients send it only when available; WEB and iOS omit it. Value is the SHA-256 digest of the Android ID after lowercasing and UTF-8 encoding, as a 64-character lowercase hex string. Never send the raw Android ID. Without this header, device management continues via deviceId only. Recognition key is (userId, platform, androidId); manufacturer and model are not part of that key. When that combination already exists with a different deviceId, every endpoint that accepts this header returns 409 DEVICE_ALREADY_REGISTERED with the existing deviceId, applies no partial changes, and does not send an OTP when applicable. Unlike platform/model mismatch (where the client generates a new installation UUID), only this conflict requires the client to adopt the backend-returned deviceId, persist it as X-Device-Id, and retry the same request once. Existing devices without an androidId hash may receive it when the device association matches. The value is a re-recognition signal, not an authentication proof. Existing device ids are returned in this conflict by design, including before OTP verification on request-otp.  | [Optional] [Defaults to `undefined`] |

### Return type

`void` (Empty response body)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **204** | Recurring task and its reminder settings deleted in the backend for all devices. Local notification removal is queued on the reminder-command outbox for affected devices; this response does not mean Android/iOS has already cleared those notifications. UserDevices are not deleted.  |  -  |
| **400** | Bad Request (e.g. missing X-Device-Id or X-Device-Platform, ANDROID/IOS without X-Device-Model, invalid device header value, or invalid X-Device-Android-Id format).  |  -  |
| **401** | Unauthorized |  -  |
| **403** | Forbidden |  -  |
| **404** | Recurring task not found |  -  |
| **409** | Conflict on a recurring-task write (POST /recurring-tasks, PATCH|DELETE /recurring-tasks/{id}). Either a device conflict (DEVICE_PLATFORM_MISMATCH, DEVICE_MODEL_MISMATCH, or DEVICE_ALREADY_REGISTERED; same rules and client retry behavior as AuthDeviceConflict — new client-generated installation UUID for platform/model mismatch; adopt backend-returned deviceId only for DEVICE_ALREADY_REGISTERED) or DAILY_RESET_REQUIRED (same rules as DailyResetConflict). No device or task changes are applied.  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## deleteTask

> deleteTask(taskId)

Delete a task

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { DeleteTaskRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new DefaultApi(config);

  const body = {
    // string
    taskId: taskId_example,
  } satisfies DeleteTaskRequest;

  try {
    const data = await api.deleteTask(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **taskId** | `string` |  | [Defaults to `undefined`] |

### Return type

`void` (Empty response body)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **204** | Task deleted |  -  |
| **401** | Unauthorized |  -  |
| **403** | Forbidden |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getCurrentUser

> User getCurrentUser(xDeviceId, xDevicePlatform)

Get current user

Returns the authenticated user. Optional X-Device-Id and X-Device-Platform look up an already registered device for the response; when either is sent, both are required. Matching device is returned in device; otherwise device is null. This endpoint does not create or update devices. 

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetCurrentUserRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new DefaultApi(config);

  const body = {
    // string | Client-generated durable device identifier. On POST /auth/request-otp and POST /auth/login-with-otp, required with X-Device-Platform whenever any device header is sent; for ANDROID or IOS, X-Device-Model is also required. On GET /users/me, when any of X-Device-Id or X-Device-Platform is sent, both must be present. Required on every PATCH /users/me/preferences call.  (optional)
    xDeviceId: 6f1d2c3a-8b4e-4f91-9c0a-1e2d3f4a5b6c,
    // DevicePlatform | Client platform. Used on POST /auth/request-otp, POST /auth/login-with-otp, and GET /users/me. Required with X-Device-Id whenever any device header is sent on the OTP endpoints; for ANDROID or IOS, X-Device-Model is also required. Required on every PATCH /users/me/preferences call.  (optional)
    xDevicePlatform: ANDROID,
  } satisfies GetCurrentUserRequest;

  try {
    const data = await api.getCurrentUser(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **xDeviceId** | `string` | Client-generated durable device identifier. On POST /auth/request-otp and POST /auth/login-with-otp, required with X-Device-Platform whenever any device header is sent; for ANDROID or IOS, X-Device-Model is also required. On GET /users/me, when any of X-Device-Id or X-Device-Platform is sent, both must be present. Required on every PATCH /users/me/preferences call.  | [Optional] [Defaults to `undefined`] |
| **xDevicePlatform** | `DevicePlatform` | Client platform. Used on POST /auth/request-otp, POST /auth/login-with-otp, and GET /users/me. Required with X-Device-Id whenever any device header is sent on the OTP endpoints; for ANDROID or IOS, X-Device-Model is also required. Required on every PATCH /users/me/preferences call.  | [Optional] [Defaults to `undefined`] [Enum: WEB, ANDROID, IOS] |

### Return type

[**User**](User.md)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | Current authenticated user |  -  |
| **400** | Bad Request (e.g. only one of X-Device-Id / X-Device-Platform sent, or invalid X-Device-Platform).  |  -  |
| **401** | Unauthorized |  -  |
| **500** | Internal Server Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getCurrentUserSubscription

> SubscriptionAccess getCurrentUserSubscription()

Get current user\&#39;s subscription

Returns the authenticated user\&#39;s current premium access and subscription details, if available. 

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetCurrentUserSubscriptionRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new DefaultApi(config);

  try {
    const data = await api.getCurrentUserSubscription();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**SubscriptionAccess**](SubscriptionAccess.md)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | Current subscription |  -  |
| **401** | Unauthorized |  -  |
| **500** | Internal Server Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getHistory

> HistoryResponse getHistory(month)

Get monthly daily history for the authenticated user

Returns the authenticated user\&#39;s recurring-task history and notes for the requested month. Ordinary board tasks are excluded. Entries are ordered by date ascending and unique per user and date. Every completed day with recurring tasks must have a recorded result, even if the user did not open the app. If at least one counted task was not completed by the daily cutoff, the day is marked as missed, including days with zero completed tasks. Dates before history tracking began may have no recorded data. Future dates are included when a note exists. Note-only entries have status unknown and null task counts. Current-day results are provisional and may change until finalized. Success is visible immediately when all counted tasks are completed. Finalized results remain unchanged; notes remain editable. Each finalized day stores a snapshot of the global recurring-task currentStreak and currentLevel after that day\&#39;s evaluation. Historical dates retain their original local date after timezone changes. Finalized missed days with counted tasks may be repaired only for the previous calendar day in the user\&#39;s timezone via POST /history/yesterday/repair. If a daily reset is due but has not yet run, the backend always performs a manual reset before returning history for the current local day. No subscription requirement is added by this contract. 

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetHistoryRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new DefaultApi(config);

  const body = {
    // string | Calendar month in YYYY-MM format; year 0001 through 9999. Invalid months are rejected. 
    month: 2026-10,
  } satisfies GetHistoryRequest;

  try {
    const data = await api.getHistory(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **month** | `string` | Calendar month in YYYY-MM format; year 0001 through 9999. Invalid months are rejected.  | [Defaults to `undefined`] |

### Return type

[**HistoryResponse**](HistoryResponse.md)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | Monthly history; days may be empty. |  -  |
| **400** | Invalid input. |  -  |
| **401** | Missing or invalid bearer authentication. |  -  |
| **500** | Internal Server Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getMasteryLevels

> Array&lt;MasteryLevel&gt; getMasteryLevels()

Get all mastery levels

Returns the complete ordered list of 24 mastery levels. This endpoint is public so the levels can be displayed before login.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetMasteryLevelsRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.getMasteryLevels();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**Array&lt;MasteryLevel&gt;**](MasteryLevel.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | Ordered list of mastery levels |  -  |
| **500** | Internal Server Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getRecurringTask

> RecurringTask getRecurringTask(recurringTaskId, xDeviceId, xDevicePlatform, xAppVersion, xDeviceManufacturer, xDeviceModel, xDeviceOSName, xDeviceOSVersion, xDeviceBrowserName, xDeviceBrowserVersion, xDeviceAndroidId)

Get a single recurring task

Returns one recurring task owned by the authenticated user (e.g. when opening the edit sheet). Requires the same device context headers as GET /recurring-tasks (including optional X-Device-Android-Id). notificationEnabled and notificationTime are for this task on the current device only; when no reminder is configured for that device, or when the device platform is WEB, notificationEnabled is false and notificationTime is null. Does not create or update devices. Conflicts: 409 DEVICE_PLATFORM_MISMATCH, DEVICE_MODEL_MISMATCH, or DEVICE_ALREADY_REGISTERED (same rules as GET /recurring-tasks / preferences; the latter includes the existing deviceId). On any of these conflicts, no device or task changes are applied and no daily reset runs. For DEVICE_PLATFORM_MISMATCH or DEVICE_MODEL_MISMATCH, the client generates and persists a new installation UUID, then retries once. Only for DEVICE_ALREADY_REGISTERED does the client adopt the backend-returned deviceId, persist it as X-Device-Id, and retry this request once. If a daily reset is due but has not yet run and there is no device conflict, the backend always performs a manual reset before returning the current day\&#39;s state for this task. 

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetRecurringTaskRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new DefaultApi(config);

  const body = {
    // string
    recurringTaskId: recurringTaskId_example,
    // string | Client-generated durable device identifier. Required on every PATCH /users/me/preferences call and on recurring-task GET/POST/PATCH/ DELETE. On preferences and recurring-task writes, identifies the device for create-or-update on (userId, deviceId); transmitted device headers are stored on that UserDevice. On recurring-task GET, provides device context for reminder fields only and does not create or update devices. 
    xDeviceId: 6f1d2c3a-8b4e-4f91-9c0a-1e2d3f4a5b6c,
    // DevicePlatform | Client platform. Required on every PATCH /users/me/preferences call and on recurring-task GET/POST/PATCH/DELETE. Must match a stored platform for (userId, deviceId) when the device already exists (409 DEVICE_PLATFORM_MISMATCH otherwise). For ANDROID or IOS, X-Device-Model is also required (400 if missing). 
    xDevicePlatform: ANDROID,
    // string | Optional app or web client version (e.g. semver). Updates only UserDevice.appVersion. Used on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored appVersion; a newly created device without this header has appVersion null. Clients omit this header when unknown.  (optional)
    xAppVersion: 1.4.0,
    // string | Optional device manufacturer. Updates UserDevice.manufacturer on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored manufacturer; a newly created device without this header has manufacturer null. Clients omit this header when unknown.  (optional)
    xDeviceManufacturer: Apple,
    // string | Device model. Formally optional. Required for ANDROID and IOS (backend validates; 400 if missing) on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task GET/POST/PATCH/DELETE when those platforms are used. Optional for WEB and allowed together with other WEB device metadata. On preferences and recurring-task writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, used for validation only and not persisted. Omitted values do not overwrite a stored model; a newly created device without this header has model null. A previously unknown stored model may be set later. Clients omit this header when unknown.  (optional)
    xDeviceModel: iPhone 15,
    // string | Optional OS name. Updates UserDevice.osName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. Allowed for WEB, ANDROID and IOS. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored osName; a newly created device without this header has osName null. Clients omit this header when unknown.  (optional)
    xDeviceOSName: iOS,
    // string | Optional OS version. Updates UserDevice.osVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored osVersion; a newly created device without this header has osVersion null. Clients omit this header when unknown.  (optional)
    xDeviceOSVersion: 17.4,
    // string | Optional browser name. Updates UserDevice.browserName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserName; a newly created device without this header has browserName null.  (optional)
    xDeviceBrowserName: Chrome,
    // string | Optional browser version. Updates UserDevice.browserVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserVersion; a newly created device without this header has browserVersion null.  (optional)
    xDeviceBrowserVersion: 131.0.6778.86,
    // string | Optional Android ID for re-recognition. Android clients send it only when available; WEB and iOS omit it. Value is the SHA-256 digest of the Android ID after lowercasing and UTF-8 encoding, as a 64-character lowercase hex string. Never send the raw Android ID. Without this header, device management continues via deviceId only. Recognition key is (userId, platform, androidId); manufacturer and model are not part of that key. When that combination already exists with a different deviceId, every endpoint that accepts this header returns 409 DEVICE_ALREADY_REGISTERED with the existing deviceId, applies no partial changes, and does not send an OTP when applicable. Unlike platform/model mismatch (where the client generates a new installation UUID), only this conflict requires the client to adopt the backend-returned deviceId, persist it as X-Device-Id, and retry the same request once. Existing devices without an androidId hash may receive it when the device association matches. The value is a re-recognition signal, not an authentication proof. Existing device ids are returned in this conflict by design, including before OTP verification on request-otp.  (optional)
    xDeviceAndroidId: a7ffc6f8bf1ed76651c14756a061d662f580ff4de43b49fa82d80a4b80f8434a,
  } satisfies GetRecurringTaskRequest;

  try {
    const data = await api.getRecurringTask(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **recurringTaskId** | `string` |  | [Defaults to `undefined`] |
| **xDeviceId** | `string` | Client-generated durable device identifier. Required on every PATCH /users/me/preferences call and on recurring-task GET/POST/PATCH/ DELETE. On preferences and recurring-task writes, identifies the device for create-or-update on (userId, deviceId); transmitted device headers are stored on that UserDevice. On recurring-task GET, provides device context for reminder fields only and does not create or update devices.  | [Defaults to `undefined`] |
| **xDevicePlatform** | `DevicePlatform` | Client platform. Required on every PATCH /users/me/preferences call and on recurring-task GET/POST/PATCH/DELETE. Must match a stored platform for (userId, deviceId) when the device already exists (409 DEVICE_PLATFORM_MISMATCH otherwise). For ANDROID or IOS, X-Device-Model is also required (400 if missing).  | [Defaults to `undefined`] [Enum: WEB, ANDROID, IOS] |
| **xAppVersion** | `string` | Optional app or web client version (e.g. semver). Updates only UserDevice.appVersion. Used on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored appVersion; a newly created device without this header has appVersion null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceManufacturer** | `string` | Optional device manufacturer. Updates UserDevice.manufacturer on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored manufacturer; a newly created device without this header has manufacturer null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceModel** | `string` | Device model. Formally optional. Required for ANDROID and IOS (backend validates; 400 if missing) on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task GET/POST/PATCH/DELETE when those platforms are used. Optional for WEB and allowed together with other WEB device metadata. On preferences and recurring-task writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, used for validation only and not persisted. Omitted values do not overwrite a stored model; a newly created device without this header has model null. A previously unknown stored model may be set later. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceOSName** | `string` | Optional OS name. Updates UserDevice.osName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. Allowed for WEB, ANDROID and IOS. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored osName; a newly created device without this header has osName null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceOSVersion** | `string` | Optional OS version. Updates UserDevice.osVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored osVersion; a newly created device without this header has osVersion null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceBrowserName** | `string` | Optional browser name. Updates UserDevice.browserName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserName; a newly created device without this header has browserName null.  | [Optional] [Defaults to `undefined`] |
| **xDeviceBrowserVersion** | `string` | Optional browser version. Updates UserDevice.browserVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserVersion; a newly created device without this header has browserVersion null.  | [Optional] [Defaults to `undefined`] |
| **xDeviceAndroidId** | `string` | Optional Android ID for re-recognition. Android clients send it only when available; WEB and iOS omit it. Value is the SHA-256 digest of the Android ID after lowercasing and UTF-8 encoding, as a 64-character lowercase hex string. Never send the raw Android ID. Without this header, device management continues via deviceId only. Recognition key is (userId, platform, androidId); manufacturer and model are not part of that key. When that combination already exists with a different deviceId, every endpoint that accepts this header returns 409 DEVICE_ALREADY_REGISTERED with the existing deviceId, applies no partial changes, and does not send an OTP when applicable. Unlike platform/model mismatch (where the client generates a new installation UUID), only this conflict requires the client to adopt the backend-returned deviceId, persist it as X-Device-Id, and retry the same request once. Existing devices without an androidId hash may receive it when the device association matches. The value is a re-recognition signal, not an authentication proof. Existing device ids are returned in this conflict by design, including before OTP verification on request-otp.  | [Optional] [Defaults to `undefined`] |

### Return type

[**RecurringTask**](RecurringTask.md)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | Recurring task found |  -  |
| **400** | Bad Request (e.g. missing X-Device-Id or X-Device-Platform, ANDROID/IOS without X-Device-Model, invalid device header value, or invalid X-Device-Android-Id format).  |  -  |
| **401** | Unauthorized |  -  |
| **403** | Forbidden |  -  |
| **404** | Recurring task not found |  -  |
| **409** | Device conflict on any endpoint that accepts device headers. DEVICE_PLATFORM_MISMATCH when the stored platform for (userId, deviceId) differs. DEVICE_MODEL_MISMATCH when both stored and submitted model are present and differ; missing model on either side does not conflict. DEVICE_ALREADY_REGISTERED when (userId, platform, androidId) matches an existing device with a different deviceId; response includes that deviceId (including on request-otp, before OTP verification). No user or device changes are applied; on request-otp no OTP is sent; on login a valid OTP is not consumed. Client retry differs by code: for DEVICE_PLATFORM_MISMATCH or DEVICE_MODEL_MISMATCH, generate and persist a new installation UUID, then retry once; only for DEVICE_ALREADY_REGISTERED adopt the backend-returned deviceId, persist it as X-Device-Id, and retry the same request once. Do not retry indefinitely. Used by OTP auth endpoints, PATCH /users/me/preferences, and recurring-task endpoints — no exceptions.  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getRecurringTaskProgress

> RecurringTaskProgress getRecurringTaskProgress()

Get recurring task progress for the authenticated user

Returns the user\&#39;s global recurring-task streak, current mastery level, and highest achievements reached. If a daily reset is due but has not yet run, the backend always performs a manual reset before returning progress. 

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetRecurringTaskProgressRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new DefaultApi(config);

  try {
    const data = await api.getRecurringTaskProgress();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**RecurringTaskProgress**](RecurringTaskProgress.md)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | Recurring task progress |  -  |
| **401** | Unauthorized |  -  |
| **403** | Forbidden |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getRecurringTasks

> Array&lt;RecurringTask&gt; getRecurringTasks(xDeviceId, xDevicePlatform, xAppVersion, xDeviceManufacturer, xDeviceModel, xDeviceOSName, xDeviceOSVersion, xDeviceBrowserName, xDeviceBrowserVersion, xDeviceAndroidId)

Get recurring tasks for the authenticated user

Returns all recurring tasks owned by the authenticated user. Requires device context via X-Device-Id and X-Device-Platform (same validation as preferences: X-Device-Model required for ANDROID/IOS, optional for WEB; X-Device-Android-Id optional). Each task\&#39;s notificationEnabled and notificationTime reflect the reminder for this task on the current device only; when no reminder is configured for that device, or when the device platform is WEB, notificationEnabled is false and notificationTime is null. Shared task fields are cross-device. This endpoint does not create or update devices. Conflicts: 409 DEVICE_PLATFORM_MISMATCH, DEVICE_MODEL_MISMATCH, or DEVICE_ALREADY_REGISTERED (same rules as request-otp / preferences; the latter includes the existing deviceId). On any of these conflicts, no device or task changes are applied and no daily reset runs. For DEVICE_PLATFORM_MISMATCH or DEVICE_MODEL_MISMATCH, the client generates and persists a new installation UUID, then retries once. Only for DEVICE_ALREADY_REGISTERED does the client adopt the backend-returned deviceId, persist it as X-Device-Id, and retry this request once. If a daily reset is due but has not yet run and there is no device conflict, the backend always performs a manual reset before returning the current day\&#39;s state. 

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetRecurringTasksRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new DefaultApi(config);

  const body = {
    // string | Client-generated durable device identifier. Required on every PATCH /users/me/preferences call and on recurring-task GET/POST/PATCH/ DELETE. On preferences and recurring-task writes, identifies the device for create-or-update on (userId, deviceId); transmitted device headers are stored on that UserDevice. On recurring-task GET, provides device context for reminder fields only and does not create or update devices. 
    xDeviceId: 6f1d2c3a-8b4e-4f91-9c0a-1e2d3f4a5b6c,
    // DevicePlatform | Client platform. Required on every PATCH /users/me/preferences call and on recurring-task GET/POST/PATCH/DELETE. Must match a stored platform for (userId, deviceId) when the device already exists (409 DEVICE_PLATFORM_MISMATCH otherwise). For ANDROID or IOS, X-Device-Model is also required (400 if missing). 
    xDevicePlatform: ANDROID,
    // string | Optional app or web client version (e.g. semver). Updates only UserDevice.appVersion. Used on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored appVersion; a newly created device without this header has appVersion null. Clients omit this header when unknown.  (optional)
    xAppVersion: 1.4.0,
    // string | Optional device manufacturer. Updates UserDevice.manufacturer on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored manufacturer; a newly created device without this header has manufacturer null. Clients omit this header when unknown.  (optional)
    xDeviceManufacturer: Apple,
    // string | Device model. Formally optional. Required for ANDROID and IOS (backend validates; 400 if missing) on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task GET/POST/PATCH/DELETE when those platforms are used. Optional for WEB and allowed together with other WEB device metadata. On preferences and recurring-task writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, used for validation only and not persisted. Omitted values do not overwrite a stored model; a newly created device without this header has model null. A previously unknown stored model may be set later. Clients omit this header when unknown.  (optional)
    xDeviceModel: iPhone 15,
    // string | Optional OS name. Updates UserDevice.osName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. Allowed for WEB, ANDROID and IOS. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored osName; a newly created device without this header has osName null. Clients omit this header when unknown.  (optional)
    xDeviceOSName: iOS,
    // string | Optional OS version. Updates UserDevice.osVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored osVersion; a newly created device without this header has osVersion null. Clients omit this header when unknown.  (optional)
    xDeviceOSVersion: 17.4,
    // string | Optional browser name. Updates UserDevice.browserName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserName; a newly created device without this header has browserName null.  (optional)
    xDeviceBrowserName: Chrome,
    // string | Optional browser version. Updates UserDevice.browserVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserVersion; a newly created device without this header has browserVersion null.  (optional)
    xDeviceBrowserVersion: 131.0.6778.86,
    // string | Optional Android ID for re-recognition. Android clients send it only when available; WEB and iOS omit it. Value is the SHA-256 digest of the Android ID after lowercasing and UTF-8 encoding, as a 64-character lowercase hex string. Never send the raw Android ID. Without this header, device management continues via deviceId only. Recognition key is (userId, platform, androidId); manufacturer and model are not part of that key. When that combination already exists with a different deviceId, every endpoint that accepts this header returns 409 DEVICE_ALREADY_REGISTERED with the existing deviceId, applies no partial changes, and does not send an OTP when applicable. Unlike platform/model mismatch (where the client generates a new installation UUID), only this conflict requires the client to adopt the backend-returned deviceId, persist it as X-Device-Id, and retry the same request once. Existing devices without an androidId hash may receive it when the device association matches. The value is a re-recognition signal, not an authentication proof. Existing device ids are returned in this conflict by design, including before OTP verification on request-otp.  (optional)
    xDeviceAndroidId: a7ffc6f8bf1ed76651c14756a061d662f580ff4de43b49fa82d80a4b80f8434a,
  } satisfies GetRecurringTasksRequest;

  try {
    const data = await api.getRecurringTasks(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **xDeviceId** | `string` | Client-generated durable device identifier. Required on every PATCH /users/me/preferences call and on recurring-task GET/POST/PATCH/ DELETE. On preferences and recurring-task writes, identifies the device for create-or-update on (userId, deviceId); transmitted device headers are stored on that UserDevice. On recurring-task GET, provides device context for reminder fields only and does not create or update devices.  | [Defaults to `undefined`] |
| **xDevicePlatform** | `DevicePlatform` | Client platform. Required on every PATCH /users/me/preferences call and on recurring-task GET/POST/PATCH/DELETE. Must match a stored platform for (userId, deviceId) when the device already exists (409 DEVICE_PLATFORM_MISMATCH otherwise). For ANDROID or IOS, X-Device-Model is also required (400 if missing).  | [Defaults to `undefined`] [Enum: WEB, ANDROID, IOS] |
| **xAppVersion** | `string` | Optional app or web client version (e.g. semver). Updates only UserDevice.appVersion. Used on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored appVersion; a newly created device without this header has appVersion null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceManufacturer** | `string` | Optional device manufacturer. Updates UserDevice.manufacturer on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored manufacturer; a newly created device without this header has manufacturer null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceModel** | `string` | Device model. Formally optional. Required for ANDROID and IOS (backend validates; 400 if missing) on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task GET/POST/PATCH/DELETE when those platforms are used. Optional for WEB and allowed together with other WEB device metadata. On preferences and recurring-task writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, used for validation only and not persisted. Omitted values do not overwrite a stored model; a newly created device without this header has model null. A previously unknown stored model may be set later. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceOSName** | `string` | Optional OS name. Updates UserDevice.osName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. Allowed for WEB, ANDROID and IOS. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored osName; a newly created device without this header has osName null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceOSVersion** | `string` | Optional OS version. Updates UserDevice.osVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored osVersion; a newly created device without this header has osVersion null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceBrowserName** | `string` | Optional browser name. Updates UserDevice.browserName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserName; a newly created device without this header has browserName null.  | [Optional] [Defaults to `undefined`] |
| **xDeviceBrowserVersion** | `string` | Optional browser version. Updates UserDevice.browserVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserVersion; a newly created device without this header has browserVersion null.  | [Optional] [Defaults to `undefined`] |
| **xDeviceAndroidId** | `string` | Optional Android ID for re-recognition. Android clients send it only when available; WEB and iOS omit it. Value is the SHA-256 digest of the Android ID after lowercasing and UTF-8 encoding, as a 64-character lowercase hex string. Never send the raw Android ID. Without this header, device management continues via deviceId only. Recognition key is (userId, platform, androidId); manufacturer and model are not part of that key. When that combination already exists with a different deviceId, every endpoint that accepts this header returns 409 DEVICE_ALREADY_REGISTERED with the existing deviceId, applies no partial changes, and does not send an OTP when applicable. Unlike platform/model mismatch (where the client generates a new installation UUID), only this conflict requires the client to adopt the backend-returned deviceId, persist it as X-Device-Id, and retry the same request once. Existing devices without an androidId hash may receive it when the device association matches. The value is a re-recognition signal, not an authentication proof. Existing device ids are returned in this conflict by design, including before OTP verification on request-otp.  | [Optional] [Defaults to `undefined`] |

### Return type

[**Array&lt;RecurringTask&gt;**](RecurringTask.md)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | List of recurring tasks |  -  |
| **400** | Bad Request (e.g. missing X-Device-Id or X-Device-Platform, ANDROID/IOS without X-Device-Model, invalid device header value, or invalid X-Device-Android-Id format).  |  -  |
| **401** | Unauthorized |  -  |
| **403** | Forbidden |  -  |
| **409** | Device conflict on any endpoint that accepts device headers. DEVICE_PLATFORM_MISMATCH when the stored platform for (userId, deviceId) differs. DEVICE_MODEL_MISMATCH when both stored and submitted model are present and differ; missing model on either side does not conflict. DEVICE_ALREADY_REGISTERED when (userId, platform, androidId) matches an existing device with a different deviceId; response includes that deviceId (including on request-otp, before OTP verification). No user or device changes are applied; on request-otp no OTP is sent; on login a valid OTP is not consumed. Client retry differs by code: for DEVICE_PLATFORM_MISMATCH or DEVICE_MODEL_MISMATCH, generate and persist a new installation UUID, then retry once; only for DEVICE_ALREADY_REGISTERED adopt the backend-returned deviceId, persist it as X-Device-Id, and retry the same request once. Do not retry indefinitely. Used by OTP auth endpoints, PATCH /users/me/preferences, and recurring-task endpoints — no exceptions.  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getReminderCommandOutbox

> Array&lt;ReminderCommandOutboxItem&gt; getReminderCommandOutbox(xDeviceId, xDevicePlatform)

List open reminder command outbox entries for the current device

Returns open reminder-command outbox entries for the authenticated user and the device identified by X-Device-Id and X-Device-Platform. At most one open entry exists per (userId, deviceId, notificationId); see ReminderCommandOutboxItem for production rules. Does not modify entries. Unknown or unassigned device id returns 200 with []. A valid WEB device also returns 200 with [] (no outbox jobs are created for WEB targets). Auth and platform checks are unchanged. 

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetReminderCommandOutboxRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new DefaultApi(config);

  const body = {
    // string | Client-generated durable device identifier. Required on GET /reminder-command-outbox and POST /reminder-command-outbox/{id}/ack together with X-Device-Platform. Scopes the operation to this device; on GET, unknown or unassigned values yield an empty list. 
    xDeviceId: 6f1d2c3a-8b4e-4f91-9c0a-1e2d3f4a5b6c,
    // DevicePlatform | Client platform. Required on GET /reminder-command-outbox and POST /reminder-command-outbox/{id}/ack. Must match the stored UserDevice platform for (userId, deviceId) when the device exists (409 DEVICE_PLATFORM_MISMATCH otherwise). WEB is allowed; GET then returns [] because outbox jobs are never created for WEB targets. 
    xDevicePlatform: ANDROID,
  } satisfies GetReminderCommandOutboxRequest;

  try {
    const data = await api.getReminderCommandOutbox(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **xDeviceId** | `string` | Client-generated durable device identifier. Required on GET /reminder-command-outbox and POST /reminder-command-outbox/{id}/ack together with X-Device-Platform. Scopes the operation to this device; on GET, unknown or unassigned values yield an empty list.  | [Defaults to `undefined`] |
| **xDevicePlatform** | `DevicePlatform` | Client platform. Required on GET /reminder-command-outbox and POST /reminder-command-outbox/{id}/ack. Must match the stored UserDevice platform for (userId, deviceId) when the device exists (409 DEVICE_PLATFORM_MISMATCH otherwise). WEB is allowed; GET then returns [] because outbox jobs are never created for WEB targets.  | [Defaults to `undefined`] [Enum: WEB, ANDROID, IOS] |

### Return type

[**Array&lt;ReminderCommandOutboxItem&gt;**](ReminderCommandOutboxItem.md)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | Open outbox entries for this user and device. Empty array when none exist, when X-Device-Id is unknown or not assigned to this user, or when the device platform is WEB.  |  -  |
| **400** | Bad Request — missing or blank X-Device-Id or X-Device-Platform, or invalid platform.  |  -  |
| **401** | Unauthorized — missing or invalid bearer authentication. |  -  |
| **409** | Stored device platform differs from X-Device-Platform. |  -  |
| **500** | Internal Server Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getTask

> Task getTask(taskId)

Get a single task

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetTaskRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new DefaultApi(config);

  const body = {
    // string
    taskId: taskId_example,
  } satisfies GetTaskRequest;

  try {
    const data = await api.getTask(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **taskId** | `string` |  | [Defaults to `undefined`] |

### Return type

[**Task**](Task.md)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | Task found |  -  |
| **401** | Unauthorized |  -  |
| **403** | Forbidden |  -  |
| **404** | Task not found |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getTasks

> Array&lt;Task&gt; getTasks()

Get tasks for the authenticated user

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetTasksRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new DefaultApi(config);

  try {
    const data = await api.getTasks();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**Array&lt;Task&gt;**](Task.md)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | List of tasks |  -  |
| **401** | Unauthorized |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## loginWithOtp

> LoginResponse loginWithOtp(loginRequest, xDeviceId, xDevicePlatform, xAppVersion, xDeviceManufacturer, xDeviceModel, xDeviceOSName, xDeviceOSVersion, xDeviceBrowserName, xDeviceBrowserVersion, xDeviceAndroidId)

Login using an email and the received OTP

Verifies the OTP and issues tokens. Token contents are unchanged. Device-header rules match request-otp. On success, user and device updates run in one transaction: the user and the device identified by (userId, deviceId) are marked verified; a missing device is created; other devices are unchanged; lastLoginAt is set. Omitted headers leave stored fields unchanged; a previously unknown model may be set. Conflicts: 409 DEVICE_PLATFORM_MISMATCH, DEVICE_MODEL_MISMATCH, or DEVICE_ALREADY_REGISTERED (same rules as request-otp; the latter includes the existing deviceId). No user or device changes; a valid OTP is not consumed. For DEVICE_PLATFORM_MISMATCH or DEVICE_MODEL_MISMATCH, the client generates and persists a new installation UUID, then retries once. Only for DEVICE_ALREADY_REGISTERED does the client adopt the backend-returned deviceId, persist it as X-Device-Id, and retry this login once. Invalid OTP performs no registration, update, or verification. Clients without device headers remain supported. 

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { LoginWithOtpRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // LoginRequest
    loginRequest: ...,
    // string | Client-generated durable device identifier. On POST /auth/request-otp and POST /auth/login-with-otp, required with X-Device-Platform whenever any device header is sent; for ANDROID or IOS, X-Device-Model is also required. On GET /users/me, when any of X-Device-Id or X-Device-Platform is sent, both must be present. Required on every PATCH /users/me/preferences call.  (optional)
    xDeviceId: 6f1d2c3a-8b4e-4f91-9c0a-1e2d3f4a5b6c,
    // DevicePlatform | Client platform. Used on POST /auth/request-otp, POST /auth/login-with-otp, and GET /users/me. Required with X-Device-Id whenever any device header is sent on the OTP endpoints; for ANDROID or IOS, X-Device-Model is also required. Required on every PATCH /users/me/preferences call.  (optional)
    xDevicePlatform: ANDROID,
    // string | Optional app or web client version (e.g. semver). Updates only UserDevice.appVersion. Used on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored appVersion; a newly created device without this header has appVersion null. Clients omit this header when unknown.  (optional)
    xAppVersion: 1.4.0,
    // string | Optional device manufacturer. Updates UserDevice.manufacturer on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored manufacturer; a newly created device without this header has manufacturer null. Clients omit this header when unknown.  (optional)
    xDeviceManufacturer: Apple,
    // string | Device model. Formally optional. Required for ANDROID and IOS (backend validates; 400 if missing) on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task GET/POST/PATCH/DELETE when those platforms are used. Optional for WEB and allowed together with other WEB device metadata. On preferences and recurring-task writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, used for validation only and not persisted. Omitted values do not overwrite a stored model; a newly created device without this header has model null. A previously unknown stored model may be set later. Clients omit this header when unknown.  (optional)
    xDeviceModel: iPhone 15,
    // string | Optional OS name. Updates UserDevice.osName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. Allowed for WEB, ANDROID and IOS. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored osName; a newly created device without this header has osName null. Clients omit this header when unknown.  (optional)
    xDeviceOSName: iOS,
    // string | Optional OS version. Updates UserDevice.osVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored osVersion; a newly created device without this header has osVersion null. Clients omit this header when unknown.  (optional)
    xDeviceOSVersion: 17.4,
    // string | Optional browser name. Updates UserDevice.browserName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserName; a newly created device without this header has browserName null.  (optional)
    xDeviceBrowserName: Chrome,
    // string | Optional browser version. Updates UserDevice.browserVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserVersion; a newly created device without this header has browserVersion null.  (optional)
    xDeviceBrowserVersion: 131.0.6778.86,
    // string | Optional Android ID for re-recognition. Android clients send it only when available; WEB and iOS omit it. Value is the SHA-256 digest of the Android ID after lowercasing and UTF-8 encoding, as a 64-character lowercase hex string. Never send the raw Android ID. Without this header, device management continues via deviceId only. Recognition key is (userId, platform, androidId); manufacturer and model are not part of that key. When that combination already exists with a different deviceId, every endpoint that accepts this header returns 409 DEVICE_ALREADY_REGISTERED with the existing deviceId, applies no partial changes, and does not send an OTP when applicable. Unlike platform/model mismatch (where the client generates a new installation UUID), only this conflict requires the client to adopt the backend-returned deviceId, persist it as X-Device-Id, and retry the same request once. Existing devices without an androidId hash may receive it when the device association matches. The value is a re-recognition signal, not an authentication proof. Existing device ids are returned in this conflict by design, including before OTP verification on request-otp.  (optional)
    xDeviceAndroidId: a7ffc6f8bf1ed76651c14756a061d662f580ff4de43b49fa82d80a4b80f8434a,
  } satisfies LoginWithOtpRequest;

  try {
    const data = await api.loginWithOtp(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **loginRequest** | [LoginRequest](LoginRequest.md) |  | |
| **xDeviceId** | `string` | Client-generated durable device identifier. On POST /auth/request-otp and POST /auth/login-with-otp, required with X-Device-Platform whenever any device header is sent; for ANDROID or IOS, X-Device-Model is also required. On GET /users/me, when any of X-Device-Id or X-Device-Platform is sent, both must be present. Required on every PATCH /users/me/preferences call.  | [Optional] [Defaults to `undefined`] |
| **xDevicePlatform** | `DevicePlatform` | Client platform. Used on POST /auth/request-otp, POST /auth/login-with-otp, and GET /users/me. Required with X-Device-Id whenever any device header is sent on the OTP endpoints; for ANDROID or IOS, X-Device-Model is also required. Required on every PATCH /users/me/preferences call.  | [Optional] [Defaults to `undefined`] [Enum: WEB, ANDROID, IOS] |
| **xAppVersion** | `string` | Optional app or web client version (e.g. semver). Updates only UserDevice.appVersion. Used on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored appVersion; a newly created device without this header has appVersion null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceManufacturer** | `string` | Optional device manufacturer. Updates UserDevice.manufacturer on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored manufacturer; a newly created device without this header has manufacturer null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceModel** | `string` | Device model. Formally optional. Required for ANDROID and IOS (backend validates; 400 if missing) on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task GET/POST/PATCH/DELETE when those platforms are used. Optional for WEB and allowed together with other WEB device metadata. On preferences and recurring-task writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, used for validation only and not persisted. Omitted values do not overwrite a stored model; a newly created device without this header has model null. A previously unknown stored model may be set later. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceOSName** | `string` | Optional OS name. Updates UserDevice.osName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. Allowed for WEB, ANDROID and IOS. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored osName; a newly created device without this header has osName null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceOSVersion** | `string` | Optional OS version. Updates UserDevice.osVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored osVersion; a newly created device without this header has osVersion null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceBrowserName** | `string` | Optional browser name. Updates UserDevice.browserName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserName; a newly created device without this header has browserName null.  | [Optional] [Defaults to `undefined`] |
| **xDeviceBrowserVersion** | `string` | Optional browser version. Updates UserDevice.browserVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserVersion; a newly created device without this header has browserVersion null.  | [Optional] [Defaults to `undefined`] |
| **xDeviceAndroidId** | `string` | Optional Android ID for re-recognition. Android clients send it only when available; WEB and iOS omit it. Value is the SHA-256 digest of the Android ID after lowercasing and UTF-8 encoding, as a 64-character lowercase hex string. Never send the raw Android ID. Without this header, device management continues via deviceId only. Recognition key is (userId, platform, androidId); manufacturer and model are not part of that key. When that combination already exists with a different deviceId, every endpoint that accepts this header returns 409 DEVICE_ALREADY_REGISTERED with the existing deviceId, applies no partial changes, and does not send an OTP when applicable. Unlike platform/model mismatch (where the client generates a new installation UUID), only this conflict requires the client to adopt the backend-returned deviceId, persist it as X-Device-Id, and retry the same request once. Existing devices without an androidId hash may receive it when the device association matches. The value is a re-recognition signal, not an authentication proof. Existing device ids are returned in this conflict by design, including before OTP verification on request-otp.  | [Optional] [Defaults to `undefined`] |

### Return type

[**LoginResponse**](LoginResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | OTP verified and access token generated. A refresh token cookie is set. |  * Set-Cookie - HttpOnly refresh token cookie (refreshToken&#x3D;...; HttpOnly; Secure; SameSite&#x3D;...) <br>  |
| **400** | Bad Request (e.g. incomplete device headers; ANDROID/IOS without X-Device-Model; invalid platform / version; or invalid X-Device-Android-Id format).  |  -  |
| **401** | Invalid or expired OTP |  -  |
| **409** | Device conflict on any endpoint that accepts device headers. DEVICE_PLATFORM_MISMATCH when the stored platform for (userId, deviceId) differs. DEVICE_MODEL_MISMATCH when both stored and submitted model are present and differ; missing model on either side does not conflict. DEVICE_ALREADY_REGISTERED when (userId, platform, androidId) matches an existing device with a different deviceId; response includes that deviceId (including on request-otp, before OTP verification). No user or device changes are applied; on request-otp no OTP is sent; on login a valid OTP is not consumed. Client retry differs by code: for DEVICE_PLATFORM_MISMATCH or DEVICE_MODEL_MISMATCH, generate and persist a new installation UUID, then retry once; only for DEVICE_ALREADY_REGISTERED adopt the backend-returned deviceId, persist it as X-Device-Id, and retry the same request once. Do not retry indefinitely. Used by OTP auth endpoints, PATCH /users/me/preferences, and recurring-task endpoints — no exceptions.  |  -  |
| **500** | Internal Server Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## logout

> logout()

Logout user and invalidate refresh token

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { LogoutRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.logout();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

`void` (Empty response body)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **204** | Successfully logged out. Refresh token cookie is cleared. |  * Set-Cookie - Clears the refresh token cookie (refreshToken&#x3D;; Max-Age&#x3D;0; ...) <br>  |
| **401** | No valid refresh token provided |  -  |
| **500** | Internal Server Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## putHistoryNote

> HistoryNoteResponse putHistoryNote(date, putHistoryNoteRequest)

Create or replace a daily history note

Stores one note per authenticated user and date. Trim leading and trailing whitespace before storage. Reject blank text and text longer than 10000 Unicode code points before trimming. Preserve internal whitespace and line breaks. Repeating the same request has the same effect. Last committed write wins. Notes are allowed without a recorded daily result and must not create success, missed, or task counts. Task results cannot be modified through this endpoint. 

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { PutHistoryNoteOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new DefaultApi(config);

  const body = {
    // Date | Valid calendar date in YYYY-MM-DD format.           Past, present, and future dates are allowed,           including dates before account creation. 
    date: 2026-10-10,
    // PutHistoryNoteRequest
    putHistoryNoteRequest: ...,
  } satisfies PutHistoryNoteOperationRequest;

  try {
    const data = await api.putHistoryNote(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **date** | `Date` | Valid calendar date in YYYY-MM-DD format.           Past, present, and future dates are allowed,           including dates before account creation.  | [Defaults to `undefined`] |
| **putHistoryNoteRequest** | [PutHistoryNoteRequest](PutHistoryNoteRequest.md) |  | |

### Return type

[**HistoryNoteResponse**](HistoryNoteResponse.md)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | Note created or replaced; returns normalized stored text. |  -  |
| **400** | Invalid input. |  -  |
| **401** | Missing or invalid bearer authentication. |  -  |
| **409** | A new local calendar day has begun and the recurring-task daily reset was due but had not yet run (cron delay or failure). Returned by every recurring-task operation that mutates resources (POST /recurring-tasks, PATCH|DELETE /recurring-tasks/{id}), and by history write operations (POST /history/yesterday/repair, PUT|DELETE /history/{date}/note). The backend rejects the mutation without applying the requested change and returns code DAILY_RESET_REQUIRED. Clients must reload via GET /recurring-tasks, GET /recurring-tasks/{id}, GET /recurring-task-progress, and GET /history; those GETs always perform the pending manual reset when due and return the current day state. Then retry against that state.  |  -  |
| **500** | Internal Server Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## refreshAccessToken

> LoginResponse refreshAccessToken()

Refresh access token using refresh token cookie

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { RefreshAccessTokenRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.refreshAccessToken();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**LoginResponse**](LoginResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | New access token issued. Refresh token cookie may be rotated. |  * Set-Cookie - HttpOnly refresh token cookie (refreshToken&#x3D;...; HttpOnly; Secure; SameSite&#x3D;...) <br>  |
| **401** | Missing, invalid, or expired refresh token |  -  |
| **500** | Internal Server Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## repairHistoryDay

> HistoryDay repairHistoryDay()

Repair yesterday\&#39;s finalized missed history day

Repairs the calendar day immediately before today in the user\&#39;s IANA timezone (same notion of today as GET /history). The client does not send a date; the backend selects that previous day. For example, when today is 2026-10-23, this operation applies to 2026-10-22 only. Retroactively treats that day as successful when the user forgot to mark all counted recurring tasks done before the daily cutoff (e.g. 6/7 and status missed). Sets success with completedTasks equal to totalTasks, records repairedAt, and recomputes global recurring-task progress and affected history streak snapshots from that date forward. Does not change today\&#39;s live recurring-task board statuses. Idempotent when that day is already success. Only applies when that day is finalized with status missed and totalTasks &gt; 0. 

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { RepairHistoryDayRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new DefaultApi(config);

  try {
    const data = await api.repairHistoryDay();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**HistoryDay**](HistoryDay.md)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | Yesterday repaired (or already success); returns the updated history day. Global progress is recomputed server-side; clients load it via GET /recurring-task-progress (e.g. on the Heute screen).  |  -  |
| **401** | Missing or invalid bearer authentication. |  -  |
| **409** | Conflict. Either yesterday cannot be repaired (code HISTORY_DAY_NOT_REPAIRABLE: e.g. not missed, not finalized, no counted tasks, no recorded yesterday, or before history tracking), or a daily reset was due and this mutation was rejected (code DAILY_RESET_REQUIRED; clients must reload and retry).  |  -  |
| **500** | Internal Server Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## requestOtp

> RequestOtp200Response requestOtp(oTPRequest, xDeviceId, xDevicePlatform, xAppVersion, xDeviceManufacturer, xDeviceModel, xDeviceOSName, xDeviceOSVersion, xDeviceBrowserName, xDeviceBrowserVersion, xDeviceAndroidId)

Request a one-time password via email

Sends a one-time password to the given email and creates or updates the user. Calls without device headers remain supported. When any device header is sent, X-Device-Id and X-Device-Platform are required; for ANDROID or IOS, X-Device-Model is also required (400 if missing). For WEB, manufacturer, model, OS name, OS version, browser name, and browser version may all be sent together and remain optional. X-App-Version, X-Device-Manufacturer, X-Device-Model (WEB), X-Device-OS-Name, X-Device-OS-Version, X-Device-Browser-Name, X-Device-Browser-Version, and X-Device-Android-Id are optional. Omitted headers leave stored fields unchanged; missing optional fields on create are null. A previously unknown model may be set. New user and device records are created unverified; already verified records are not reset. Conflicts: 409 DEVICE_PLATFORM_MISMATCH if (userId, deviceId) exists with a different platform; 409 DEVICE_MODEL_MISMATCH if both stored and submitted model are present and differ; 409 DEVICE_ALREADY_REGISTERED when (userId, platform, androidId) already maps to another deviceId (response includes that deviceId). On any of these conflicts, no user or device changes are applied and no OTP is sent. For DEVICE_PLATFORM_MISMATCH or DEVICE_MODEL_MISMATCH, the client generates and persists a new installation UUID, then retries once. Only for DEVICE_ALREADY_REGISTERED does the client adopt the backend-returned deviceId, persist it as X-Device-Id, and retry this request once. 

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { RequestOtpRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // OTPRequest
    oTPRequest: ...,
    // string | Client-generated durable device identifier. On POST /auth/request-otp and POST /auth/login-with-otp, required with X-Device-Platform whenever any device header is sent; for ANDROID or IOS, X-Device-Model is also required. On GET /users/me, when any of X-Device-Id or X-Device-Platform is sent, both must be present. Required on every PATCH /users/me/preferences call.  (optional)
    xDeviceId: 6f1d2c3a-8b4e-4f91-9c0a-1e2d3f4a5b6c,
    // DevicePlatform | Client platform. Used on POST /auth/request-otp, POST /auth/login-with-otp, and GET /users/me. Required with X-Device-Id whenever any device header is sent on the OTP endpoints; for ANDROID or IOS, X-Device-Model is also required. Required on every PATCH /users/me/preferences call.  (optional)
    xDevicePlatform: ANDROID,
    // string | Optional app or web client version (e.g. semver). Updates only UserDevice.appVersion. Used on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored appVersion; a newly created device without this header has appVersion null. Clients omit this header when unknown.  (optional)
    xAppVersion: 1.4.0,
    // string | Optional device manufacturer. Updates UserDevice.manufacturer on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored manufacturer; a newly created device without this header has manufacturer null. Clients omit this header when unknown.  (optional)
    xDeviceManufacturer: Apple,
    // string | Device model. Formally optional. Required for ANDROID and IOS (backend validates; 400 if missing) on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task GET/POST/PATCH/DELETE when those platforms are used. Optional for WEB and allowed together with other WEB device metadata. On preferences and recurring-task writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, used for validation only and not persisted. Omitted values do not overwrite a stored model; a newly created device without this header has model null. A previously unknown stored model may be set later. Clients omit this header when unknown.  (optional)
    xDeviceModel: iPhone 15,
    // string | Optional OS name. Updates UserDevice.osName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. Allowed for WEB, ANDROID and IOS. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored osName; a newly created device without this header has osName null. Clients omit this header when unknown.  (optional)
    xDeviceOSName: iOS,
    // string | Optional OS version. Updates UserDevice.osVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored osVersion; a newly created device without this header has osVersion null. Clients omit this header when unknown.  (optional)
    xDeviceOSVersion: 17.4,
    // string | Optional browser name. Updates UserDevice.browserName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserName; a newly created device without this header has browserName null.  (optional)
    xDeviceBrowserName: Chrome,
    // string | Optional browser version. Updates UserDevice.browserVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserVersion; a newly created device without this header has browserVersion null.  (optional)
    xDeviceBrowserVersion: 131.0.6778.86,
    // string | Optional Android ID for re-recognition. Android clients send it only when available; WEB and iOS omit it. Value is the SHA-256 digest of the Android ID after lowercasing and UTF-8 encoding, as a 64-character lowercase hex string. Never send the raw Android ID. Without this header, device management continues via deviceId only. Recognition key is (userId, platform, androidId); manufacturer and model are not part of that key. When that combination already exists with a different deviceId, every endpoint that accepts this header returns 409 DEVICE_ALREADY_REGISTERED with the existing deviceId, applies no partial changes, and does not send an OTP when applicable. Unlike platform/model mismatch (where the client generates a new installation UUID), only this conflict requires the client to adopt the backend-returned deviceId, persist it as X-Device-Id, and retry the same request once. Existing devices without an androidId hash may receive it when the device association matches. The value is a re-recognition signal, not an authentication proof. Existing device ids are returned in this conflict by design, including before OTP verification on request-otp.  (optional)
    xDeviceAndroidId: a7ffc6f8bf1ed76651c14756a061d662f580ff4de43b49fa82d80a4b80f8434a,
  } satisfies RequestOtpRequest;

  try {
    const data = await api.requestOtp(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **oTPRequest** | [OTPRequest](OTPRequest.md) |  | |
| **xDeviceId** | `string` | Client-generated durable device identifier. On POST /auth/request-otp and POST /auth/login-with-otp, required with X-Device-Platform whenever any device header is sent; for ANDROID or IOS, X-Device-Model is also required. On GET /users/me, when any of X-Device-Id or X-Device-Platform is sent, both must be present. Required on every PATCH /users/me/preferences call.  | [Optional] [Defaults to `undefined`] |
| **xDevicePlatform** | `DevicePlatform` | Client platform. Used on POST /auth/request-otp, POST /auth/login-with-otp, and GET /users/me. Required with X-Device-Id whenever any device header is sent on the OTP endpoints; for ANDROID or IOS, X-Device-Model is also required. Required on every PATCH /users/me/preferences call.  | [Optional] [Defaults to `undefined`] [Enum: WEB, ANDROID, IOS] |
| **xAppVersion** | `string` | Optional app or web client version (e.g. semver). Updates only UserDevice.appVersion. Used on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored appVersion; a newly created device without this header has appVersion null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceManufacturer** | `string` | Optional device manufacturer. Updates UserDevice.manufacturer on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored manufacturer; a newly created device without this header has manufacturer null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceModel** | `string` | Device model. Formally optional. Required for ANDROID and IOS (backend validates; 400 if missing) on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task GET/POST/PATCH/DELETE when those platforms are used. Optional for WEB and allowed together with other WEB device metadata. On preferences and recurring-task writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, used for validation only and not persisted. Omitted values do not overwrite a stored model; a newly created device without this header has model null. A previously unknown stored model may be set later. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceOSName** | `string` | Optional OS name. Updates UserDevice.osName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. Allowed for WEB, ANDROID and IOS. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored osName; a newly created device without this header has osName null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceOSVersion** | `string` | Optional OS version. Updates UserDevice.osVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored osVersion; a newly created device without this header has osVersion null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceBrowserName** | `string` | Optional browser name. Updates UserDevice.browserName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserName; a newly created device without this header has browserName null.  | [Optional] [Defaults to `undefined`] |
| **xDeviceBrowserVersion** | `string` | Optional browser version. Updates UserDevice.browserVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserVersion; a newly created device without this header has browserVersion null.  | [Optional] [Defaults to `undefined`] |
| **xDeviceAndroidId** | `string` | Optional Android ID for re-recognition. Android clients send it only when available; WEB and iOS omit it. Value is the SHA-256 digest of the Android ID after lowercasing and UTF-8 encoding, as a 64-character lowercase hex string. Never send the raw Android ID. Without this header, device management continues via deviceId only. Recognition key is (userId, platform, androidId); manufacturer and model are not part of that key. When that combination already exists with a different deviceId, every endpoint that accepts this header returns 409 DEVICE_ALREADY_REGISTERED with the existing deviceId, applies no partial changes, and does not send an OTP when applicable. Unlike platform/model mismatch (where the client generates a new installation UUID), only this conflict requires the client to adopt the backend-returned deviceId, persist it as X-Device-Id, and retry the same request once. Existing devices without an androidId hash may receive it when the device association matches. The value is a re-recognition signal, not an authentication proof. Existing device ids are returned in this conflict by design, including before OTP verification on request-otp.  | [Optional] [Defaults to `undefined`] |

### Return type

[**RequestOtp200Response**](RequestOtp200Response.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | OTP successfully sent |  -  |
| **400** | Bad Request (e.g. invalid email format; incomplete device headers; ANDROID/IOS without X-Device-Model; invalid platform / version; or invalid X-Device-Android-Id format).  |  -  |
| **409** | Device conflict on any endpoint that accepts device headers. DEVICE_PLATFORM_MISMATCH when the stored platform for (userId, deviceId) differs. DEVICE_MODEL_MISMATCH when both stored and submitted model are present and differ; missing model on either side does not conflict. DEVICE_ALREADY_REGISTERED when (userId, platform, androidId) matches an existing device with a different deviceId; response includes that deviceId (including on request-otp, before OTP verification). No user or device changes are applied; on request-otp no OTP is sent; on login a valid OTP is not consumed. Client retry differs by code: for DEVICE_PLATFORM_MISMATCH or DEVICE_MODEL_MISMATCH, generate and persist a new installation UUID, then retry once; only for DEVICE_ALREADY_REGISTERED adopt the backend-returned deviceId, persist it as X-Device-Id, and retry the same request once. Do not retry indefinitely. Used by OTP auth endpoints, PATCH /users/me/preferences, and recurring-task endpoints — no exceptions.  |  -  |
| **500** | Internal Server Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## updateRecurringTask

> RecurringTask updateRecurringTask(recurringTaskId, xDeviceId, xDevicePlatform, updateRecurringTaskRequest, xAppVersion, xDeviceManufacturer, xDeviceModel, xDeviceOSName, xDeviceOSVersion, xDeviceBrowserName, xDeviceBrowserVersion, xDeviceAndroidId)

Update a recurring task

Updates title, description, status, or per-device notification settings of a recurring task. Device-header rules match PATCH /users/me/preferences (required id/platform; model required for ANDROID/IOS; X-Device-Android-Id and other metadata when known). A missing device is created; an existing device is updated per metadata rules. Device change and task update are atomic. Omitted notificationEnabled and notificationTime leave the current device\&#39;s reminder settings unchanged; when sent, changes apply only to this task on the current device. Shared task data remains cross-device. notificationEnabled and notificationTime stay directly on the task request and response; clients need not know any separate storage. Outbox production follows ReminderCommandOutboxItem for ANDROID/IOS target devices: enabling or changing an active reminder (including time or used notification content) → upsert; disabling → cancel; time-only change while disabled → no upsert. WEB targets never receive outbox entries; a WEB request may still enqueue jobs for other ANDROID/IOS devices when applicable. Conflicts: 409 DEVICE_PLATFORM_MISMATCH, DEVICE_MODEL_MISMATCH, or DEVICE_ALREADY_REGISTERED (same rules as request-otp / preferences; the latter includes the existing deviceId). On any of these conflicts, no device, task, or outbox changes are applied. For DEVICE_PLATFORM_MISMATCH or DEVICE_MODEL_MISMATCH, the client generates and persists a new installation UUID, then retries once. Only for DEVICE_ALREADY_REGISTERED does the client adopt the backend-returned deviceId, persist it as X-Device-Id, and retry this request once. WEB does not support reminders: notificationEnabled true or a non-empty notificationTime yields 400 WEB_REMINDERS_NOT_SUPPORTED and rejects the entire request with no partial changes. Omitted reminder fields, false, and null remain allowed. 

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { UpdateRecurringTaskOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new DefaultApi(config);

  const body = {
    // string
    recurringTaskId: recurringTaskId_example,
    // string | Client-generated durable device identifier. Required on every PATCH /users/me/preferences call and on recurring-task GET/POST/PATCH/ DELETE. On preferences and recurring-task writes, identifies the device for create-or-update on (userId, deviceId); transmitted device headers are stored on that UserDevice. On recurring-task GET, provides device context for reminder fields only and does not create or update devices. 
    xDeviceId: 6f1d2c3a-8b4e-4f91-9c0a-1e2d3f4a5b6c,
    // DevicePlatform | Client platform. Required on every PATCH /users/me/preferences call and on recurring-task GET/POST/PATCH/DELETE. Must match a stored platform for (userId, deviceId) when the device already exists (409 DEVICE_PLATFORM_MISMATCH otherwise). For ANDROID or IOS, X-Device-Model is also required (400 if missing). 
    xDevicePlatform: ANDROID,
    // UpdateRecurringTaskRequest
    updateRecurringTaskRequest: ...,
    // string | Optional app or web client version (e.g. semver). Updates only UserDevice.appVersion. Used on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored appVersion; a newly created device without this header has appVersion null. Clients omit this header when unknown.  (optional)
    xAppVersion: 1.4.0,
    // string | Optional device manufacturer. Updates UserDevice.manufacturer on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored manufacturer; a newly created device without this header has manufacturer null. Clients omit this header when unknown.  (optional)
    xDeviceManufacturer: Apple,
    // string | Device model. Formally optional. Required for ANDROID and IOS (backend validates; 400 if missing) on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task GET/POST/PATCH/DELETE when those platforms are used. Optional for WEB and allowed together with other WEB device metadata. On preferences and recurring-task writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, used for validation only and not persisted. Omitted values do not overwrite a stored model; a newly created device without this header has model null. A previously unknown stored model may be set later. Clients omit this header when unknown.  (optional)
    xDeviceModel: iPhone 15,
    // string | Optional OS name. Updates UserDevice.osName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. Allowed for WEB, ANDROID and IOS. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored osName; a newly created device without this header has osName null. Clients omit this header when unknown.  (optional)
    xDeviceOSName: iOS,
    // string | Optional OS version. Updates UserDevice.osVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored osVersion; a newly created device without this header has osVersion null. Clients omit this header when unknown.  (optional)
    xDeviceOSVersion: 17.4,
    // string | Optional browser name. Updates UserDevice.browserName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserName; a newly created device without this header has browserName null.  (optional)
    xDeviceBrowserName: Chrome,
    // string | Optional browser version. Updates UserDevice.browserVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserVersion; a newly created device without this header has browserVersion null.  (optional)
    xDeviceBrowserVersion: 131.0.6778.86,
    // string | Optional Android ID for re-recognition. Android clients send it only when available; WEB and iOS omit it. Value is the SHA-256 digest of the Android ID after lowercasing and UTF-8 encoding, as a 64-character lowercase hex string. Never send the raw Android ID. Without this header, device management continues via deviceId only. Recognition key is (userId, platform, androidId); manufacturer and model are not part of that key. When that combination already exists with a different deviceId, every endpoint that accepts this header returns 409 DEVICE_ALREADY_REGISTERED with the existing deviceId, applies no partial changes, and does not send an OTP when applicable. Unlike platform/model mismatch (where the client generates a new installation UUID), only this conflict requires the client to adopt the backend-returned deviceId, persist it as X-Device-Id, and retry the same request once. Existing devices without an androidId hash may receive it when the device association matches. The value is a re-recognition signal, not an authentication proof. Existing device ids are returned in this conflict by design, including before OTP verification on request-otp.  (optional)
    xDeviceAndroidId: a7ffc6f8bf1ed76651c14756a061d662f580ff4de43b49fa82d80a4b80f8434a,
  } satisfies UpdateRecurringTaskOperationRequest;

  try {
    const data = await api.updateRecurringTask(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **recurringTaskId** | `string` |  | [Defaults to `undefined`] |
| **xDeviceId** | `string` | Client-generated durable device identifier. Required on every PATCH /users/me/preferences call and on recurring-task GET/POST/PATCH/ DELETE. On preferences and recurring-task writes, identifies the device for create-or-update on (userId, deviceId); transmitted device headers are stored on that UserDevice. On recurring-task GET, provides device context for reminder fields only and does not create or update devices.  | [Defaults to `undefined`] |
| **xDevicePlatform** | `DevicePlatform` | Client platform. Required on every PATCH /users/me/preferences call and on recurring-task GET/POST/PATCH/DELETE. Must match a stored platform for (userId, deviceId) when the device already exists (409 DEVICE_PLATFORM_MISMATCH otherwise). For ANDROID or IOS, X-Device-Model is also required (400 if missing).  | [Defaults to `undefined`] [Enum: WEB, ANDROID, IOS] |
| **updateRecurringTaskRequest** | [UpdateRecurringTaskRequest](UpdateRecurringTaskRequest.md) |  | |
| **xAppVersion** | `string` | Optional app or web client version (e.g. semver). Updates only UserDevice.appVersion. Used on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored appVersion; a newly created device without this header has appVersion null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceManufacturer** | `string` | Optional device manufacturer. Updates UserDevice.manufacturer on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored manufacturer; a newly created device without this header has manufacturer null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceModel** | `string` | Device model. Formally optional. Required for ANDROID and IOS (backend validates; 400 if missing) on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task GET/POST/PATCH/DELETE when those platforms are used. Optional for WEB and allowed together with other WEB device metadata. On preferences and recurring-task writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, used for validation only and not persisted. Omitted values do not overwrite a stored model; a newly created device without this header has model null. A previously unknown stored model may be set later. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceOSName** | `string` | Optional OS name. Updates UserDevice.osName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. Allowed for WEB, ANDROID and IOS. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored osName; a newly created device without this header has osName null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceOSVersion** | `string` | Optional OS version. Updates UserDevice.osVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored osVersion; a newly created device without this header has osVersion null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceBrowserName** | `string` | Optional browser name. Updates UserDevice.browserName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserName; a newly created device without this header has browserName null.  | [Optional] [Defaults to `undefined`] |
| **xDeviceBrowserVersion** | `string` | Optional browser version. Updates UserDevice.browserVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserVersion; a newly created device without this header has browserVersion null.  | [Optional] [Defaults to `undefined`] |
| **xDeviceAndroidId** | `string` | Optional Android ID for re-recognition. Android clients send it only when available; WEB and iOS omit it. Value is the SHA-256 digest of the Android ID after lowercasing and UTF-8 encoding, as a 64-character lowercase hex string. Never send the raw Android ID. Without this header, device management continues via deviceId only. Recognition key is (userId, platform, androidId); manufacturer and model are not part of that key. When that combination already exists with a different deviceId, every endpoint that accepts this header returns 409 DEVICE_ALREADY_REGISTERED with the existing deviceId, applies no partial changes, and does not send an OTP when applicable. Unlike platform/model mismatch (where the client generates a new installation UUID), only this conflict requires the client to adopt the backend-returned deviceId, persist it as X-Device-Id, and retry the same request once. Existing devices without an androidId hash may receive it when the device association matches. The value is a re-recognition signal, not an authentication proof. Existing device ids are returned in this conflict by design, including before OTP verification on request-otp.  | [Optional] [Defaults to `undefined`] |

### Return type

[**RecurringTask**](RecurringTask.md)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | Recurring task updated |  -  |
| **400** | Bad Request (e.g. invalid body, missing X-Device-Id or X-Device-Platform, ANDROID/IOS without X-Device-Model, invalid device header value, or invalid X-Device-Android-Id format), or WEB_REMINDERS_NOT_SUPPORTED when WEB sends notificationEnabled true or a non-empty notificationTime.  |  -  |
| **401** | Unauthorized |  -  |
| **403** | Forbidden |  -  |
| **404** | Recurring task not found |  -  |
| **409** | Conflict on a recurring-task write (POST /recurring-tasks, PATCH|DELETE /recurring-tasks/{id}). Either a device conflict (DEVICE_PLATFORM_MISMATCH, DEVICE_MODEL_MISMATCH, or DEVICE_ALREADY_REGISTERED; same rules and client retry behavior as AuthDeviceConflict — new client-generated installation UUID for platform/model mismatch; adopt backend-returned deviceId only for DEVICE_ALREADY_REGISTERED) or DAILY_RESET_REQUIRED (same rules as DailyResetConflict). No device or task changes are applied.  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## updateTask

> Task updateTask(taskId, updateTaskRequest)

Update a task

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { UpdateTaskOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new DefaultApi(config);

  const body = {
    // string
    taskId: taskId_example,
    // UpdateTaskRequest
    updateTaskRequest: ...,
  } satisfies UpdateTaskOperationRequest;

  try {
    const data = await api.updateTask(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **taskId** | `string` |  | [Defaults to `undefined`] |
| **updateTaskRequest** | [UpdateTaskRequest](UpdateTaskRequest.md) |  | |

### Return type

[**Task**](Task.md)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | Task updated |  -  |
| **400** | Invalid request |  -  |
| **401** | Unauthorized |  -  |
| **403** | Forbidden |  -  |
| **404** | Task not found |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## updateUserPreferences

> UserPreferencesResponse updateUserPreferences(xDeviceId, xDevicePlatform, updateUserPreferencesRequest, xAppVersion, xDeviceManufacturer, xDeviceModel, xDeviceOSName, xDeviceOSVersion, xDeviceBrowserName, xDeviceBrowserVersion, xDeviceAndroidId)

Update current user\&#39;s preferences

Updates preferences for the authenticated user. Requires a non-empty JSON body with at least one supported preference field (missing body, null, and {} are rejected). X-Device-Id and X-Device-Platform are required on every call. X-Device-Model is formally optional but required for ANDROID and IOS (400 if missing); for WEB it remains optional. All other device headers may be sent when known; clients omit unknown optional values rather than sending null. The device for (userId, deviceId) is created or updated and all transmitted device information from the headers is stored. Omitted optional headers do not overwrite stored values. Body dailyReviewNotificationEnabled and dailyReviewNotificationTime update UserDevice.dailyReviewNotificationEnabled and UserDevice.dailyReviewNotificationTime. Language, timezone, and onboarding fields remain on the user and do not require UserDevice creation by themselves. Device create/update and all preference changes run in the same transaction: on any error, no changes are applied. Device app version is sent only via X-App-Version. Device conflicts yield 409 DEVICE_PLATFORM_MISMATCH, DEVICE_MODEL_MISMATCH, or DEVICE_ALREADY_REGISTERED with no changes. For platform or model mismatch the client generates and persists a new installation UUID, then retries once; only for DEVICE_ALREADY_REGISTERED does the client adopt the backend-returned deviceId, persist it, and retry once. Optional X-Device-Android-Id (SHA-256 hash) enables Android re-recognition; see that parameter. Clients call this endpoint when language, timezone, device metadata, or versions changed; when completing or skipping onboarding or the personal intro; or on explicit profile/notification changes — not on every start or foreground return. Onboarding and personal-intro timestamps are sent only for that event. Unchanged values may still be sent. User and UserPreferencesResponse no longer include user-level daily-review notification fields or mobileAppVersion; per-device daily-review settings are returned on device. Reminder-command outbox production for daily_review follows ReminderCommandOutboxItem (enable/change → upsert; disable → cancel; language/timezone changes that affect active local reminders → upsert for affected ANDROID/IOS devices; WEB targets never receive outbox entries; unchanged or non-reminder data → no entry). The requesting platform may be WEB; only the target device platform matters. Domain, device, and outbox changes are atomic. WEB does not support reminders: dailyReviewNotificationEnabled true or a non-empty dailyReviewNotificationTime yields 400 WEB_REMINDERS_NOT_SUPPORTED and rejects the entire request with no partial changes. Omitted reminder fields, false, and null remain allowed. WEB responses return dailyReviewNotificationEnabled false and dailyReviewNotificationTime null on device. 

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { UpdateUserPreferencesOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new DefaultApi(config);

  const body = {
    // string | Client-generated durable device identifier. Required on every PATCH /users/me/preferences call and on recurring-task GET/POST/PATCH/ DELETE. On preferences and recurring-task writes, identifies the device for create-or-update on (userId, deviceId); transmitted device headers are stored on that UserDevice. On recurring-task GET, provides device context for reminder fields only and does not create or update devices. 
    xDeviceId: 6f1d2c3a-8b4e-4f91-9c0a-1e2d3f4a5b6c,
    // DevicePlatform | Client platform. Required on every PATCH /users/me/preferences call and on recurring-task GET/POST/PATCH/DELETE. Must match a stored platform for (userId, deviceId) when the device already exists (409 DEVICE_PLATFORM_MISMATCH otherwise). For ANDROID or IOS, X-Device-Model is also required (400 if missing). 
    xDevicePlatform: ANDROID,
    // UpdateUserPreferencesRequest
    updateUserPreferencesRequest: ...,
    // string | Optional app or web client version (e.g. semver). Updates only UserDevice.appVersion. Used on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored appVersion; a newly created device without this header has appVersion null. Clients omit this header when unknown.  (optional)
    xAppVersion: 1.4.0,
    // string | Optional device manufacturer. Updates UserDevice.manufacturer on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored manufacturer; a newly created device without this header has manufacturer null. Clients omit this header when unknown.  (optional)
    xDeviceManufacturer: Apple,
    // string | Device model. Formally optional. Required for ANDROID and IOS (backend validates; 400 if missing) on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task GET/POST/PATCH/DELETE when those platforms are used. Optional for WEB and allowed together with other WEB device metadata. On preferences and recurring-task writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, used for validation only and not persisted. Omitted values do not overwrite a stored model; a newly created device without this header has model null. A previously unknown stored model may be set later. Clients omit this header when unknown.  (optional)
    xDeviceModel: iPhone 15,
    // string | Optional OS name. Updates UserDevice.osName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. Allowed for WEB, ANDROID and IOS. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored osName; a newly created device without this header has osName null. Clients omit this header when unknown.  (optional)
    xDeviceOSName: iOS,
    // string | Optional OS version. Updates UserDevice.osVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored osVersion; a newly created device without this header has osVersion null. Clients omit this header when unknown.  (optional)
    xDeviceOSVersion: 17.4,
    // string | Optional browser name. Updates UserDevice.browserName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserName; a newly created device without this header has browserName null.  (optional)
    xDeviceBrowserName: Chrome,
    // string | Optional browser version. Updates UserDevice.browserVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserVersion; a newly created device without this header has browserVersion null.  (optional)
    xDeviceBrowserVersion: 131.0.6778.86,
    // string | Optional Android ID for re-recognition. Android clients send it only when available; WEB and iOS omit it. Value is the SHA-256 digest of the Android ID after lowercasing and UTF-8 encoding, as a 64-character lowercase hex string. Never send the raw Android ID. Without this header, device management continues via deviceId only. Recognition key is (userId, platform, androidId); manufacturer and model are not part of that key. When that combination already exists with a different deviceId, every endpoint that accepts this header returns 409 DEVICE_ALREADY_REGISTERED with the existing deviceId, applies no partial changes, and does not send an OTP when applicable. Unlike platform/model mismatch (where the client generates a new installation UUID), only this conflict requires the client to adopt the backend-returned deviceId, persist it as X-Device-Id, and retry the same request once. Existing devices without an androidId hash may receive it when the device association matches. The value is a re-recognition signal, not an authentication proof. Existing device ids are returned in this conflict by design, including before OTP verification on request-otp.  (optional)
    xDeviceAndroidId: a7ffc6f8bf1ed76651c14756a061d662f580ff4de43b49fa82d80a4b80f8434a,
  } satisfies UpdateUserPreferencesOperationRequest;

  try {
    const data = await api.updateUserPreferences(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **xDeviceId** | `string` | Client-generated durable device identifier. Required on every PATCH /users/me/preferences call and on recurring-task GET/POST/PATCH/ DELETE. On preferences and recurring-task writes, identifies the device for create-or-update on (userId, deviceId); transmitted device headers are stored on that UserDevice. On recurring-task GET, provides device context for reminder fields only and does not create or update devices.  | [Defaults to `undefined`] |
| **xDevicePlatform** | `DevicePlatform` | Client platform. Required on every PATCH /users/me/preferences call and on recurring-task GET/POST/PATCH/DELETE. Must match a stored platform for (userId, deviceId) when the device already exists (409 DEVICE_PLATFORM_MISMATCH otherwise). For ANDROID or IOS, X-Device-Model is also required (400 if missing).  | [Defaults to `undefined`] [Enum: WEB, ANDROID, IOS] |
| **updateUserPreferencesRequest** | [UpdateUserPreferencesRequest](UpdateUserPreferencesRequest.md) |  | |
| **xAppVersion** | `string` | Optional app or web client version (e.g. semver). Updates only UserDevice.appVersion. Used on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored appVersion; a newly created device without this header has appVersion null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceManufacturer** | `string` | Optional device manufacturer. Updates UserDevice.manufacturer on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored manufacturer; a newly created device without this header has manufacturer null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceModel** | `string` | Device model. Formally optional. Required for ANDROID and IOS (backend validates; 400 if missing) on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task GET/POST/PATCH/DELETE when those platforms are used. Optional for WEB and allowed together with other WEB device metadata. On preferences and recurring-task writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, used for validation only and not persisted. Omitted values do not overwrite a stored model; a newly created device without this header has model null. A previously unknown stored model may be set later. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceOSName** | `string` | Optional OS name. Updates UserDevice.osName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. Allowed for WEB, ANDROID and IOS. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Omitted values do not overwrite a stored osName; a newly created device without this header has osName null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceOSVersion** | `string` | Optional OS version. Updates UserDevice.osVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Allowed together with other WEB device metadata. Omitted values do not overwrite a stored osVersion; a newly created device without this header has osVersion null. Clients omit this header when unknown.  | [Optional] [Defaults to `undefined`] |
| **xDeviceBrowserName** | `string` | Optional browser name. Updates UserDevice.browserName on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserName; a newly created device without this header has browserName null.  | [Optional] [Defaults to `undefined`] |
| **xDeviceBrowserVersion** | `string` | Optional browser version. Updates UserDevice.browserVersion on POST /auth/request-otp, POST /auth/login-with-otp, PATCH /users/me/preferences, and recurring-task POST/PATCH/DELETE. On those writes, stored with the create-or-update of (userId, deviceId). On recurring-task GET, may be sent but is not persisted. Optional for all platforms: ANDROID and IOS clients need not send it; WEB clients send it when available. Omitted values do not overwrite a stored browserVersion; a newly created device without this header has browserVersion null.  | [Optional] [Defaults to `undefined`] |
| **xDeviceAndroidId** | `string` | Optional Android ID for re-recognition. Android clients send it only when available; WEB and iOS omit it. Value is the SHA-256 digest of the Android ID after lowercasing and UTF-8 encoding, as a 64-character lowercase hex string. Never send the raw Android ID. Without this header, device management continues via deviceId only. Recognition key is (userId, platform, androidId); manufacturer and model are not part of that key. When that combination already exists with a different deviceId, every endpoint that accepts this header returns 409 DEVICE_ALREADY_REGISTERED with the existing deviceId, applies no partial changes, and does not send an OTP when applicable. Unlike platform/model mismatch (where the client generates a new installation UUID), only this conflict requires the client to adopt the backend-returned deviceId, persist it as X-Device-Id, and retry the same request once. Existing devices without an androidId hash may receive it when the device association matches. The value is a re-recognition signal, not an authentication proof. Existing device ids are returned in this conflict by design, including before OTP verification on request-otp.  | [Optional] [Defaults to `undefined`] |

### Return type

[**UserPreferencesResponse**](UserPreferencesResponse.md)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | User preferences successfully updated |  -  |
| **400** | Bad Request (e.g. missing body, null body, empty object {}, no supported preference field, missing X-Device-Id or X-Device-Platform, ANDROID/IOS without X-Device-Model, invalid language, timezone, dailyReviewNotificationTime, device header value, or invalid X-Device-Android-Id), or WEB_REMINDERS_NOT_SUPPORTED when WEB sends dailyReviewNotificationEnabled true or a non-empty dailyReviewNotificationTime.  |  -  |
| **401** | Unauthorized |  -  |
| **409** | Device conflict on any endpoint that accepts device headers. DEVICE_PLATFORM_MISMATCH when the stored platform for (userId, deviceId) differs. DEVICE_MODEL_MISMATCH when both stored and submitted model are present and differ; missing model on either side does not conflict. DEVICE_ALREADY_REGISTERED when (userId, platform, androidId) matches an existing device with a different deviceId; response includes that deviceId (including on request-otp, before OTP verification). No user or device changes are applied; on request-otp no OTP is sent; on login a valid OTP is not consumed. Client retry differs by code: for DEVICE_PLATFORM_MISMATCH or DEVICE_MODEL_MISMATCH, generate and persist a new installation UUID, then retry once; only for DEVICE_ALREADY_REGISTERED adopt the backend-returned deviceId, persist it as X-Device-Id, and retry the same request once. Do not retry indefinitely. Used by OTP auth endpoints, PATCH /users/me/preferences, and recurring-task endpoints — no exceptions.  |  -  |
| **500** | Internal Server Error |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)

