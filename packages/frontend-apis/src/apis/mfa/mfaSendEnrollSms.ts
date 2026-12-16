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
export type MfaSendEnrollSmsRequest = {
    mfa_phone_number: string
}

/////////////////
///////////////// Errors specific to this request
/////////////////
export interface MfaSendEnrollSmsBadRequestResponse extends ApiErrorResponse {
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
export type MfaSendEnrollSmsSuccessResponse = {
    challenge_id: string
}

export type MfaSendEnrollSmsErrorResponse =
    | MfaSendEnrollSmsBadRequestResponse
    | UnauthorizedResponse
    | UnexpectedErrorResponse
    | EmailNotConfirmedResponse

/////////////////
///////////////// Visitor
/////////////////
export type MfaSendEnrollSmsVisitor = LoggedInVisitor & {
    success: (data: MfaSendEnrollSmsSuccessResponse) => void
    badRequest?: (error: MfaSendEnrollSmsBadRequestResponse) => void
}

/////////////////
///////////////// The actual Request
/////////////////
export type MfaSendEnrollSmsFn = ReturnType<typeof mfaSendEnrollSms>

export const mfaSendEnrollSms = (authUrl: string) => async (request: MfaSendEnrollSmsRequest) => {
    return makeRequest<MfaSendEnrollSmsVisitor, MfaSendEnrollSmsErrorResponse, MfaSendEnrollSmsSuccessResponse>({
        authUrl,
        path: '/mfa/phone/enroll',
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
    const apiCall = mfaSendEnrollSms('https://auth.example.com')
    const response = await apiCall({ mfa_phone_number: '+15555555555' })

    await response.handle({
        success: async () => {
            console.log('MFA enrollment SMS sent successfully')
        },
        badRequest: (error) => {
            console.log('Bad request', error)
        },
    })
}
