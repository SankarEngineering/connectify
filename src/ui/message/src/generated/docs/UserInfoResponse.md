
# UserInfoResponse


## Properties

Name | Type
------------ | -------------
`user` | [UserCreationResponse](UserCreationResponse.md)
`orgName` | string
`orgId` | number
`orgType` | string
`role` | string

## Example

```typescript
import type { UserInfoResponse } from ''

// TODO: Update the object below with actual values
const example = {
  "user": null,
  "orgName": null,
  "orgId": null,
  "orgType": null,
  "role": null,
} satisfies UserInfoResponse

console.log(example)

// Convert the instance to a JSON string
const exampleJSON: string = JSON.stringify(example)
console.log(exampleJSON)

// Parse the JSON string back to an object
const exampleParsed = JSON.parse(exampleJSON) as UserInfoResponse
console.log(exampleParsed)
```

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


