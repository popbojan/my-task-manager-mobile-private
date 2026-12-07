
# UpdateUserPreferences400Response


## Properties

Name | Type
------------ | -------------
`code` | string
`statusCode` | number
`error` | string
`message` | string

## Example

```typescript
import type { UpdateUserPreferences400Response } from ''

// TODO: Update the object below with actual values
const example = {
  "code": null,
  "statusCode": null,
  "error": Bad Request,
  "message": Reminders are not supported on WEB. Omit reminder fields or send enabled false and time null.
,
} satisfies UpdateUserPreferences400Response

console.log(example)

// Convert the instance to a JSON string
const exampleJSON: string = JSON.stringify(example)
console.log(exampleJSON)

// Parse the JSON string back to an object
const exampleParsed = JSON.parse(exampleJSON) as UpdateUserPreferences400Response
console.log(exampleParsed)
```

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


