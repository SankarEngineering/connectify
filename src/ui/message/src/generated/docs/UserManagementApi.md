# UserManagementApi

All URIs are relative to *http://localhost:9090*

| Method | HTTP request | Description |
|------------- | ------------- | -------------|
| [**activateAccount**](UserManagementApi.md#activateaccount) | **GET** /api/user/activate/{email}/{otp} |  |
| [**forgetPasswordMail**](UserManagementApi.md#forgetpasswordmail) | **GET** /api/user/forget-password |  |
| [**forgetPasswordMail1**](UserManagementApi.md#forgetpasswordmail1) | **POST** /api/user/forget-password |  |
| [**login**](UserManagementApi.md#login) | **POST** /api/user/login | User login |
| [**resendActivateOtp**](UserManagementApi.md#resendactivateotp) | **GET** /api/user/activate/{email}/resend |  |
| [**resetPassword**](UserManagementApi.md#resetpassword) | **POST** /api/user/reset-passowrd |  |
| [**signup**](UserManagementApi.md#signup) | **POST** /api/user/signup | Register a new user |
| [**userInfo**](UserManagementApi.md#userinfo) | **GET** /api/user/me |  |



## activateAccount

> { [key: string]: string; } activateAccount(otp, email)



### Example

```ts
import {
  Configuration,
  UserManagementApi,
} from '';
import type { ActivateAccountRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new UserManagementApi(config);

  const body = {
    // string
    otp: otp_example,
    // string
    email: email_example,
  } satisfies ActivateAccountRequest;

  try {
    const data = await api.activateAccount(body);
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
| **otp** | `string` |  | [Defaults to `undefined`] |
| **email** | `string` |  | [Defaults to `undefined`] |

### Return type

**{ [key: string]: string; }**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `*/*`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | OK |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## forgetPasswordMail

> { [key: string]: string; } forgetPasswordMail(email)



### Example

```ts
import {
  Configuration,
  UserManagementApi,
} from '';
import type { ForgetPasswordMailRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new UserManagementApi(config);

  const body = {
    // string
    email: email_example,
  } satisfies ForgetPasswordMailRequest;

  try {
    const data = await api.forgetPasswordMail(body);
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
| **email** | `string` |  | [Defaults to `undefined`] |

### Return type

**{ [key: string]: string; }**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `*/*`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | OK |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## forgetPasswordMail1

> { [key: string]: string; } forgetPasswordMail1(forgetPassword)



### Example

```ts
import {
  Configuration,
  UserManagementApi,
} from '';
import type { ForgetPasswordMail1Request } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new UserManagementApi(config);

  const body = {
    // ForgetPassword
    forgetPassword: ...,
  } satisfies ForgetPasswordMail1Request;

  try {
    const data = await api.forgetPasswordMail1(body);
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
| **forgetPassword** | [ForgetPassword](ForgetPassword.md) |  | |

### Return type

**{ [key: string]: string; }**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `*/*`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | OK |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## login

> UserLoginResponse login(userLoginRequest)

User login

Authenticates a user and returns a JWT token

### Example

```ts
import {
  Configuration,
  UserManagementApi,
} from '';
import type { LoginRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new UserManagementApi(config);

  const body = {
    // UserLoginRequest
    userLoginRequest: ...,
  } satisfies LoginRequest;

  try {
    const data = await api.login(body);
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
| **userLoginRequest** | [UserLoginRequest](UserLoginRequest.md) |  | |

### Return type

[**UserLoginResponse**](UserLoginResponse.md)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `*/*`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | Login successful |  -  |
| **401** | Invalid credentials |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## resendActivateOtp

> { [key: string]: string; } resendActivateOtp(email)



### Example

```ts
import {
  Configuration,
  UserManagementApi,
} from '';
import type { ResendActivateOtpRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new UserManagementApi(config);

  const body = {
    // string
    email: email_example,
  } satisfies ResendActivateOtpRequest;

  try {
    const data = await api.resendActivateOtp(body);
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
| **email** | `string` |  | [Defaults to `undefined`] |

### Return type

**{ [key: string]: string; }**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `*/*`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | OK |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## resetPassword

> { [key: string]: string; } resetPassword(resetPassword)



### Example

```ts
import {
  Configuration,
  UserManagementApi,
} from '';
import type { ResetPasswordRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new UserManagementApi(config);

  const body = {
    // ResetPassword
    resetPassword: ...,
  } satisfies ResetPasswordRequest;

  try {
    const data = await api.resetPassword(body);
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
| **resetPassword** | [ResetPassword](ResetPassword.md) |  | |

### Return type

**{ [key: string]: string; }**

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `*/*`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | OK |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## signup

> UserCreationResponse signup(userCreationRequest)

Register a new user

Creates a new user account with the provided information

### Example

```ts
import {
  Configuration,
  UserManagementApi,
} from '';
import type { SignupRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new UserManagementApi(config);

  const body = {
    // UserCreationRequest
    userCreationRequest: ...,
  } satisfies SignupRequest;

  try {
    const data = await api.signup(body);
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
| **userCreationRequest** | [UserCreationRequest](UserCreationRequest.md) |  | |

### Return type

[**UserCreationResponse**](UserCreationResponse.md)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `*/*`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | User successfully created |  -  |
| **400** | Invalid input data |  -  |
| **409** | User already exists |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## userInfo

> UserInfoResponse userInfo()



### Example

```ts
import {
  Configuration,
  UserManagementApi,
} from '';
import type { UserInfoRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const config = new Configuration({ 
    // Configure HTTP bearer authorization: bearerAuth
    accessToken: "YOUR BEARER TOKEN",
  });
  const api = new UserManagementApi(config);

  try {
    const data = await api.userInfo();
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

[**UserInfoResponse**](UserInfoResponse.md)

### Authorization

[bearerAuth](../README.md#bearerAuth)

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `*/*`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** | OK |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)

