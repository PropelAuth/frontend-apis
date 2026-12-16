import { getVisitorOrUndefined, unmatchedCase } from '../../helpers/error_utils'
import {
    EmailNotConfirmedResponse,
    ErrorCode,
    IncorrectMfaCodeErrorResponse,
    MfaAccountLockedErrorResponse,
    MfaNotEnabledErrorResponse,
    ResourceNotFoundErrorResponse,
    UnauthorizedResponse,
    UnexpectedErrorResponse,
    UserAccountDisabledErrorResponse,
} from '../../helpers/errors'
import { makeRequest, LoggedInVisitor } from '../../helpers/request'

/////////////////
export type MfaVerifyReauthSmsRequest = {
    challenge_id: string
    code: string
}

/////////////////
///////////////// Errors specific to this request
/////////////////

/////////////////
///////////////// Success and Error Responses
/////////////////
export type MfaVerifyReauthSmsSuccessResponse = {
    mfa_grant: string
}

export type MfaVerifyReauthSmsErrorResponse =
    | MfaNotEnabledErrorResponse
    | MfaAccountLockedErrorResponse
    | UserAccountDisabledErrorResponse
    | IncorrectMfaCodeErrorResponse
    | ResourceNotFoundErrorResponse
    | UnauthorizedResponse
    | UnexpectedErrorResponse
    | EmailNotConfirmedResponse

/////////////////
///////////////// Visitor
/////////////////
export type MfaVerifyReauthSmsVisitor = LoggedInVisitor & {
    success: (data: MfaVerifyReauthSmsSuccessResponse) => void
    mfaNotEnabled?: (error: MfaNotEnabledErrorResponse) => void
    accountLocked?: (error: MfaAccountLockedErrorResponse) => void
    accountDisabled?: (error: UserAccountDisabledErrorResponse) => void
    invalidCode?: (error: IncorrectMfaCodeErrorResponse) => void
    phoneNotFound?: (error: ResourceNotFoundErrorResponse) => void
}

/////////////////
///////////////// The actual Request
/////////////////
export type MfaVerifyReauthSmsFn = ReturnType<typeof mfaVerifyReauthSms>

export const mfaVerifyReauthSms = (authUrl: string) => async (request: MfaVerifyReauthSmsRequest) => {
    return makeRequest<MfaVerifyReauthSmsVisitor, MfaVerifyReauthSmsErrorResponse, MfaVerifyReauthSmsSuccessResponse>({
        authUrl,
        path: '/mfa/reauth/phone/verify',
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
                case ErrorCode.UserAccountDisabled:
                    return getVisitorOrUndefined(visitor.accountDisabled, error)
                case ErrorCode.IncorrectMfaCode:
                    return getVisitorOrUndefined(visitor.invalidCode, error)
                case ErrorCode.ResourceNotFound:
                    return getVisitorOrUndefined(visitor.phoneNotFound, error)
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
    const apiCall = mfaVerifyReauthSms('https://auth.example.com')
    const response = await apiCall({ challenge_id: '123456', code: '654321' })

    await response.handle({
        success: async () => {
            console.log('MFA reauthenticated successfully')
        },
        invalidCode: (error) => {
            console.log('Invalid code', error)
        },
    })
}
