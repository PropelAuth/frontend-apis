import { getVisitorOrUndefined, unmatchedCase } from '../../helpers/error_utils'
import {
    EmailNotConfirmedResponse,
    ErrorCode,
    MfaAccountLockedErrorResponse,
    MfaNotEnabledErrorResponse,
    PhoneMfaDisabledErrorResponse,
    PhoneRateLimitedErrorResponse,
    ResourceNotFoundErrorResponse,
    UnauthorizedResponse,
    UnexpectedErrorResponse,
} from '../../helpers/errors'
import { makeRequest, LoggedInVisitor } from '../../helpers/request'

/////////////////
export type MfaSendReauthSmsRequest = {
    mfa_phone_id: string
}

/////////////////
///////////////// Errors specific to this request
/////////////////

/////////////////
///////////////// Success and Error Responses
/////////////////
export type MfaSendReauthSmsSuccessResponse = {
    challenge_id: string
}

export type MfaSendReauthSmsErrorResponse =
    | MfaNotEnabledErrorResponse
    | MfaAccountLockedErrorResponse
    | PhoneRateLimitedErrorResponse
    | ResourceNotFoundErrorResponse
    | PhoneMfaDisabledErrorResponse
    | UnauthorizedResponse
    | UnexpectedErrorResponse
    | EmailNotConfirmedResponse

/////////////////
///////////////// Visitor
/////////////////
export type MfaSendReauthSmsVisitor = LoggedInVisitor & {
    success: (data: MfaSendReauthSmsSuccessResponse) => void
    mfaNotEnabled?: (error: MfaNotEnabledErrorResponse) => void
    accountLocked?: (error: MfaAccountLockedErrorResponse) => void
    rateLimited?: (error: PhoneRateLimitedErrorResponse) => void
    phoneNotFound?: (error: ResourceNotFoundErrorResponse) => void
    phoneMfaDisabled?: (error: PhoneMfaDisabledErrorResponse) => void
}

/////////////////
///////////////// The actual Request
/////////////////
export type MfaSendReauthSmsFn = ReturnType<typeof mfaSendReauthSms>

export const mfaSendReauthSms = (authUrl: string) => async (request: MfaSendReauthSmsRequest) => {
    return makeRequest<MfaSendReauthSmsVisitor, MfaSendReauthSmsErrorResponse, MfaSendReauthSmsSuccessResponse>({
        authUrl,
        path: '/mfa/reauth/phone/send',
        method: 'POST',
        body: request,
        parseResponseAsJson: true,
        responseToSuccessHandler: (response, visitor) => {
            return () => visitor.success(response)
        },
        responseToErrorHandler: (error, visitor) => {
            const { error_code: errorCode } = error
            switch (errorCode) {
                case ErrorCode.MfaNotEnabled:
                    return getVisitorOrUndefined(visitor.mfaNotEnabled, error)
                case ErrorCode.UserAccountMfaLocked:
                    return getVisitorOrUndefined(visitor.accountLocked, error)
                case ErrorCode.PhoneRateLimited:
                    return getVisitorOrUndefined(visitor.rateLimited, error)
                case ErrorCode.ResourceNotFound:
                    return getVisitorOrUndefined(visitor.phoneNotFound, error)
                case ErrorCode.ActionDisabled:
                    return getVisitorOrUndefined(visitor.phoneMfaDisabled, error)
                case ErrorCode.Unauthorized:
                    return getVisitorOrUndefined(visitor.unauthorized, error)
                case ErrorCode.EmailNotConfirmed:
                    return getVisitorOrUndefined(visitor.emailNotConfirmed, error)
                case ErrorCode.UnexpectedError:
                    return getVisitorOrUndefined(visitor.unexpectedOrUnhandled, error)
                default:
                    unmatchedCase(errorCode)
                    return undefined
            }
        },
    })
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
async function example() {
    const apiCall = mfaSendReauthSms('https://auth.example.com')
    const response = await apiCall({ mfa_phone_id: '123456' })

    await response.handle({
        success: async () => {
            console.log('MFA reauth SMS sent successfully')
        },
        rateLimited: (error) => {
            console.log('Phone rate limited', error)
        },
        phoneNotFound: (error) => {
            console.log('Phone not found', error)
        },
    })
}
