
# UserLoginResponse


## Properties

Name | Type
------------ | -------------
`authToken` | string
`refreshToken` | string
`expiresAt` | Date

## Example

```typescript
import type { UserLoginResponse } from ''

// TODO: Update the object below with actual values
const example = {
  "authToken": null,
  "refreshToken": null,
  "expiresAt": null,
} satisfies UserLoginResponse

console.log(example)

// Convert the instance to a JSON string
const exampleJSON: string = JSON.stringify(example)
console.log(exampleJSON)

// Parse the JSON string back to an object
const exampleParsed = JSON.parse(exampleJSON) as UserLoginResponse
console.log(exampleParsed)
```

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


