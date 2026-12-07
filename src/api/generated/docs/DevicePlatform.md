
# DevicePlatform

Client platform for a registered UserDevice. WEB remains valid for device registration and management but does not support reminders (daily_review or recurring_task). Reminder-command outbox entries are never created for WEB target devices. 

## Properties

Name | Type
------------ | -------------

## Example

```typescript
import type { DevicePlatform } from ''

// TODO: Update the object below with actual values
const example = {
} satisfies DevicePlatform

console.log(example)

// Convert the instance to a JSON string
const exampleJSON: string = JSON.stringify(example)
console.log(exampleJSON)

// Parse the JSON string back to an object
const exampleParsed = JSON.parse(exampleJSON) as DevicePlatform
console.log(exampleParsed)
```

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


