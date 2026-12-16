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
export type FetchMfaBackupCodesRequest = {
    mfa_grant: string
}

/////////////////
///////////////// Errors specific to this request
/////////////////
export interface FetchMfaBackupCodesBadRequestResponse extends ApiErrorResponse {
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
export type FetchMfaBackupCodesSuccessResponse = {
    backup_codes: string[]
}

export type FetchMfaBackupCodesErrorResponse =
    | FetchMfaBackupCodesBadRequestResponse
    | UnauthorizedResponse
    | UnexpectedErrorResponse
    | EmailNotConfirmedResponse

/////////////////
///////////////// Visitor
/////////////////
export type FetchMfaBackupCodesVisitor = LoggedInVisitor & {
    success: (data: FetchMfaBackupCodesSuccessResponse) => void
    badRequest?: (error: FetchMfaBackupCodesBadRequestResponse) => void
}

/////////////////
///////////////// The actual Request
/////////////////
export type FetchMfaBackupCodesFn = ReturnType<typeof fetchMfaBackupCodes>

export const fetchMfaBackupCodes = (authUrl: string) => async (request: FetchMfaBackupCodesRequest) => {
    return makeRequest<
        FetchMfaBackupCodesVisitor,
        FetchMfaBackupCodesErrorResponse,
        FetchMfaBackupCodesSuccessResponse
    >({
        authUrl,
        path: '/mfa/backup_codes',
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
    const apiCall = fetchMfaBackupCodes('https://auth.example.com')
    const response = await apiCall({ mfa_grant: '123456' })

    await response.handle({
        success: async () => {
            console.log('Fetched backup codes successfully')
        },
        badRequest: (error) => {
            console.log('Bad request', error)
        },
    })
}
