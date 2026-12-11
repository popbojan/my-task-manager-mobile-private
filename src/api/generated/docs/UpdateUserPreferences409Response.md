
# UpdateUserPreferences409Response


## Properties

Name | Type
------------ | -------------
`code` | string
`statusCode` | number
`error` | string
`message` | string
`deviceId` | string

## Example

```typescript
import type { UpdateUserPreferences409Response } from ''

// TODO: Update the object below with actual values
const example = {
  "code": null,
  "statusCode": null,
  "error": Conflict,
  "message": This Android installation is already registered under another device id. Persist the returned deviceId and retry once.
,
  "deviceId": 6f1d2c3a-8b4e-4f91-9c0a-1e2d3f4a5b6c,
} satisfies UpdateUserPreferences409Response

console.log(example)

// Convert the instance to a JSON string
const exampleJSON: string = JSON.stringify(example)
console.log(exampleJSON)

// Parse the JSON string back to an object
const exampleParsed = JSON.parse(exampleJSON) as UpdateUserPreferences409Response
console.log(exampleParsed)
```

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


