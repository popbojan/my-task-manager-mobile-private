
# ReminderCommandOutboxItem

Open reminder-command outbox entry for one user and ANDROID/IOS device. Discriminated by reminderType. No notification content fields are stored in the outbox. WEB target devices never receive entries (daily_review or recurring_task). The target UserDevice platform decides; a WEB requesting client may still enqueue jobs for other ANDROID/IOS devices of the same user. Production — recurring_task (ANDROID/IOS targets only): create with reminder enabled, or enable / change an active reminder on the affected device (including time or used notification content) → upsert. Disable → cancel for that device. Time-only change while the reminder is off → no upsert. Delete task → cancel for every ANDROID/IOS device that had a reminder; open entries for that notificationId are updated accordingly; identifiers needed for cancel remain after the task is deleted. Production — daily_review (PATCH /users/me/preferences, ANDROID/IOS targets only): same enable/change → upsert and disable → cancel rules for the affected device. Language or timezone: when the change alters the locally applied reminder, queue upsert for active reminders on affected ANDROID/IOS devices. Unchanged or non-reminder data produces no entry. Coalesce: at most one open entry per (userId, deviceId, notificationId). A newer relevant change replaces that entry\'s command and increments revision. Domain, device, and outbox changes are atomic (all succeed or all roll back). Processing: upsert applies current task/device settings; ack with a stale revision must not remove a newer entry. 

## Properties

Name | Type
------------ | -------------
`id` | string
`userId` | string
`deviceId` | string
`platform` | [DevicePlatform](DevicePlatform.md)
`reminderType` | string
`command` | [ReminderCommand](ReminderCommand.md)
`taskId` | string
`notificationId` | string
`revision` | number

## Example

```typescript
import type { ReminderCommandOutboxItem } from ''

// TODO: Update the object below with actual values
const example = {
  "id": outbox-123,
  "userId": user-123,
  "deviceId": device-123,
  "platform": null,
  "reminderType": null,
  "command": null,
  "taskId": task-123,
  "notificationId": recurring-reminder-task-123,
  "revision": 1,
} satisfies ReminderCommandOutboxItem

console.log(example)

// Convert the instance to a JSON string
const exampleJSON: string = JSON.stringify(example)
console.log(exampleJSON)

// Parse the JSON string back to an object
const exampleParsed = JSON.parse(exampleJSON) as ReminderCommandOutboxItem
console.log(exampleParsed)
```

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


