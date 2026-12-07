
# RecurringTask

Recurring task for the authenticated user. Shared fields (title, description, status, streak, reset timestamps) are cross-device. notificationEnabled and notificationTime remain direct fields on this response and are scoped to the requesting device from the device headers. For WEB, reminders are not supported: responses always use notificationEnabled false and notificationTime null. Clients need not know any separate reminder storage. 

## Properties

Name | Type
------------ | -------------
`id` | string
`title` | string
`description` | string
`status` | [RecurringTaskStatus](RecurringTaskStatus.md)
`streakCount` | number
`lastCompletedAt` | Date
`lastResetAt` | Date
`nextResetAt` | Date
`notificationEnabled` | boolean
`notificationTime` | string
`createdAt` | Date
`updatedAt` | Date

## Example

```typescript
import type { RecurringTask } from ''

// TODO: Update the object below with actual values
const example = {
  "id": null,
  "title": Learning German,
  "description": Reading or writing for 30 minutes,
  "status": null,
  "streakCount": 7,
  "lastCompletedAt": 2026-06-06T18:30Z,
  "lastResetAt": 2026-06-06T22:03Z,
  "nextResetAt": 2026-06-07T22:00Z,
  "notificationEnabled": true,
  "notificationTime": 09:30,
  "createdAt": null,
  "updatedAt": null,
} satisfies RecurringTask

console.log(example)

// Convert the instance to a JSON string
const exampleJSON: string = JSON.stringify(example)
console.log(exampleJSON)

// Parse the JSON string back to an object
const exampleParsed = JSON.parse(exampleJSON) as RecurringTask
console.log(exampleParsed)
```

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


