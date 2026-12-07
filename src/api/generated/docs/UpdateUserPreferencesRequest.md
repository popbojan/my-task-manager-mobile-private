
# UpdateUserPreferencesRequest

Required non-empty JSON object with at least one supported preference field (anyOf). Unknown properties are rejected. Clients that previously sent webLastLoginAt must stop; login time is set only on successful OTP login. Call when language, timezone, device metadata, or versions changed; when completing or skipping onboarding or the personal intro; or when the user explicitly changes preferences (including notifications). Onboarding and personal-intro timestamps are sent only for that event. Unchanged values may be included; regular start/foreground sync is not required. Language, timezone, and onboarding remain on the user and do not require UserDevice creation by themselves. Body dailyReviewNotificationEnabled and dailyReviewNotificationTime update only UserDevice.dailyReviewNotificationEnabled and UserDevice.dailyReviewNotificationTime. Device create-or-update from headers and all preference changes share one transaction. Device app version is sent only via X-App-Version. 

## Properties

Name | Type
------------ | -------------
`language` | [Language](Language.md)
`timezone` | string
`dailyReviewNotificationEnabled` | boolean
`dailyReviewNotificationTime` | string
`personalIntroSeenAt` | Date
`mobileOnboardingSeenAt` | Date
`webOnboardingSeenAt` | Date
`personalFocusTaskName` | string
`personalFocusMotivation` | string
`webLastSeenAt` | Date

## Example

```typescript
import type { UpdateUserPreferencesRequest } from ''

// TODO: Update the object below with actual values
const example = {
  "language": null,
  "timezone": Europe/Berlin,
  "dailyReviewNotificationEnabled": null,
  "dailyReviewNotificationTime": 14:45,
  "personalIntroSeenAt": null,
  "mobileOnboardingSeenAt": null,
  "webOnboardingSeenAt": null,
  "personalFocusTaskName": null,
  "personalFocusMotivation": null,
  "webLastSeenAt": null,
} satisfies UpdateUserPreferencesRequest

console.log(example)

// Convert the instance to a JSON string
const exampleJSON: string = JSON.stringify(example)
console.log(exampleJSON)

// Parse the JSON string back to an object
const exampleParsed = JSON.parse(exampleJSON) as UpdateUserPreferencesRequest
console.log(exampleParsed)
```

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


