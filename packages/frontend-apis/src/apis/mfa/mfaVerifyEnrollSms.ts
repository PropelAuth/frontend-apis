import { getVisitorOrUndefined, unmatchedCase } from '../../helpers/error_utils'
import {
    ApiErrorForSpecificFields,
    EmailNotConfirmedResponse,
    ErrorCode,
    PhoneMfaDisabledErrorResponse,
    UnauthorizedResponse,
    UnexpectedErrorResponse,
} from '../../helpers/errors'
import { makeRequest, LoggedInVisitor } from '../../helpers/request'

/////////////////
export type MfaVerifyEnrollSmsRequest = {
    code: string
    challenge_id: string
}

/////////////////
///////////////// Errors specific to this request
/////////////////
export interface MfaVerifyEnrollSmsBadRequestResponse extends ApiErrorForSpecificFields {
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
export type MfaVerifyEnrollSmsSuccessResponse = {
    mfa_phone_number: string
    mfa_phone_id: string
}

export type MfaVerifyEnrollSmsErrorResponse =
    | MfaVerifyEnrollSmsBadRequestResponse
    | PhoneMfaDisabledErrorResponse
    | UnauthorizedResponse
    | UnexpectedErrorResponse
    | EmailNotConfirmedResponse

/////////////////
///////////////// Visitor
/////////////////
export type MfaVerifyEnrollSmsVisitor = LoggedInVisitor & {
    success: (data: MfaVerifyEnrollSmsSuccessResponse) => void
    badRequest?: (error: MfaVerifyEnrollSmsBadRequestResponse) => void
    phoneMfaDisabled?: (error: PhoneMfaDisabledErrorResponse) => void
}

/////////////////
///////////////// The actual Request
/////////////////
export type MfaVerifyEnrollSmsFn = ReturnType<typeof mfaVerifyEnrollSms>

export const mfaVerifyEnrollSms = (authUrl: string) => async (request: MfaVerifyEnrollSmsRequest) => {
    return makeRequest<MfaVerifyEnrollSmsVisitor, MfaVerifyEnrollSmsErrorResponse, MfaVerifyEnrollSmsSuccessResponse>({
        authUrl,
        path: `/mfa/phone/enroll/${encodeURIComponent(request.challenge_id)}`,
        method: 'POST',
        body: { code: request.code },
        parseResponseAsJson: true,
        responseToSuccessHandler: (response, visitor) => {
            return () => visitor.success(response)
        },
        responseToErrorHandler: (error, visitor) => {
            const { error_code: errorCode } = error
            switch (errorCode) {
                case ErrorCode.InvalidRequestFields:
                    return getVisitorOrUndefined(visitor.badRequest, error)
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
    const apiCall = mfaVerifyEnrollSms('https://auth.example.com')
    const response = await apiCall({ challenge_id: '123456', code: '654321' })

    await response.handle({
        success: async () => {
            console.log('MFA enrollment SMS verified successfully')
        },
        badRequest: (error) => {
            console.log('Bad request', error)
        },
    })
}
