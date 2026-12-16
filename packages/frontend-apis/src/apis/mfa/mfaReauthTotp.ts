import { getVisitorOrUndefined, unmatchedCase } from '../../helpers/error_utils'
import {
    ApiErrorForSpecificFields,
    EmailNotConfirmedResponse,
    ErrorCode,
    IncorrectMfaCodeErrorResponse,
    MfaAccountLockedErrorResponse,
    MfaNotEnabledErrorResponse,
    UnauthorizedResponse,
    UnexpectedErrorResponse,
} from '../../helpers/errors'
import { makeRequest, LoggedInVisitor } from '../../helpers/request'

/////////////////
export type MfaReauthTotpRequest = {
    code: string
}

/////////////////
///////////////// Errors specific to this request
/////////////////
export interface MfaReauthTotpBadRequestResponse extends ApiErrorForSpecificFields {
    error_code: ErrorCode.InvalidRequestFields
    user_facing_errors: {
        code: string
    }
    field_errors: {
        code: string
    }
}

/////////////////
///////////////// Success and Error Responses
/////////////////
export type MfaReauthTotpSuccessResponse = {
    mfa_grant: string
}

export type MfaReauthTotpErrorResponse =
    | MfaReauthTotpBadRequestResponse
    | MfaNotEnabledErrorResponse
    | MfaAccountLockedErrorResponse
    | IncorrectMfaCodeErrorResponse
    | UnauthorizedResponse
    | UnexpectedErrorResponse
    | EmailNotConfirmedResponse

/////////////////
///////////////// Visitor
/////////////////
export type MfaReauthTotpVisitor = LoggedInVisitor & {
    success: (data: MfaReauthTotpSuccessResponse) => void
    badRequest?: (error: MfaReauthTotpBadRequestResponse) => void
    mfaNotEnabled?: (error: MfaNotEnabledErrorResponse) => void
    accountLocked?: (error: MfaAccountLockedErrorResponse) => void
    invalidCode?: (error: IncorrectMfaCodeErrorResponse) => void
}

/////////////////
///////////////// The actual Request
/////////////////
export type MfaReauthTotpFn = ReturnType<typeof mfaReauthTotp>

export const mfaReauthTotp = (authUrl: string) => async (request: MfaReauthTotpRequest) => {
    return makeRequest<MfaReauthTotpVisitor, MfaReauthTotpErrorResponse, MfaReauthTotpSuccessResponse>({
        authUrl,
        path: '/mfa/reauth/totp',
        method: 'POST',
        body: request,
        parseResponseAsJson: true,
        responseToSuccessHandler: (response, visitor) => {
            return () => visitor.success(response)
        },
        responseToErrorHandler: (error, visitor) => {
            const { error_code: errorCode } = error
            switch (errorCode) {
                case ErrorCode.InvalidRequestFields:
                    return getVisitorOrUndefined(visitor.badRequest, error)
                case ErrorCode.MfaNotEnabled:
                    return getVisitorOrUndefined(visitor.mfaNotEnabled, error)
                case ErrorCode.UserAccountMfaLocked:
                    return getVisitorOrUndefined(visitor.accountLocked, error)
                case ErrorCode.IncorrectMfaCode:
                    return getVisitorOrUndefined(visitor.invalidCode, error)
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
    const apiCall = mfaReauthTotp('https://auth.example.com')
    const response = await apiCall({ code: '123456' })

    await response.handle({
        success: async () => {
            console.log('MFA reauthenticated successfully')
        },
        badRequest: (error) => {
            console.log('Bad request', error)
        },
    })
}
