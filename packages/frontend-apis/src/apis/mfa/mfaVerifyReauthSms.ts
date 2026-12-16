import { getVisitorOrUndefined, unmatchedCase } from '../../helpers/error_utils'
import {
    ApiErrorResponse,
    EmailNotConfirmedResponse,
    ErrorCode,
    UnauthorizedResponse,
    UnexpectedErrorResponse,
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
export interface MfaVerifyReauthSmsBadRequestResponse extends ApiErrorResponse {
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
export type MfaVerifyReauthSmsSuccessResponse = {
    mfa_grant: string
}

export type MfaVerifyReauthSmsErrorResponse =
    | MfaVerifyReauthSmsBadRequestResponse
    | UnauthorizedResponse
    | UnexpectedErrorResponse
    | EmailNotConfirmedResponse

/////////////////
///////////////// Visitor
/////////////////
export type MfaVerifyReauthSmsVisitor = LoggedInVisitor & {
    success: (data: MfaVerifyReauthSmsSuccessResponse) => void
    badRequest?: (error: MfaVerifyReauthSmsBadRequestResponse) => void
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
                case ErrorCode.InvalidRequestFields:
                    return getVisitorOrUndefined(visitor.badRequest, error)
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
        badRequest: (error) => {
            console.log('Bad request', error)
        },
    })
}
