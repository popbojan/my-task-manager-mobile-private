
# UpdateRecurringTaskRequest

Partial update. Omitted notificationEnabled and notificationTime leave the current device\'s reminder settings unchanged. When sent, reminder fields apply only to this task on the current device. Shared fields remain cross-device. notificationEnabled and notificationTime stay directly on the request; clients need not know any separate storage. On WEB, notificationEnabled true or a non-empty notificationTime yields 400 WEB_REMINDERS_NOT_SUPPORTED for the entire request. 

## Properties

Name | Type
------------ | -------------
`title` | string
`description` | string
`status` | [RecurringTaskStatus](RecurringTaskStatus.md)
`notificationEnabled` | boolean
`notificationTime` | string

## Example

```typescript
import type { UpdateRecurringTaskRequest } from ''

// TODO: Update the object below with actual values
const example = {
  "title": Learning German,
  "description": null,
  "status": null,
  "notificationEnabled": null,
  "notificationTime": null,
} satisfies UpdateRecurringTaskRequest

console.log(example)

// Convert the instance to a JSON string
const exampleJSON: string = JSON.stringify(example)
console.log(exampleJSON)

// Parse the JSON string back to an object
const exampleParsed = JSON.parse(exampleJSON) as UpdateRecurringTaskRequest
console.log(exampleParsed)
```

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


