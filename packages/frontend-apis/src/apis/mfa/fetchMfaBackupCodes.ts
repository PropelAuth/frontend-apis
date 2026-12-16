import { getVisitorOrUndefined, unmatchedCase } from '../../helpers/error_utils'
import {
    ActionRequiresMfaResponse,
    EmailNotConfirmedResponse,
    ErrorCode,
    MfaNotEnabledErrorResponse,
    UnauthorizedResponse,
    UnexpectedErrorResponse,
} from '../../helpers/errors'
import { makeRequest, LoggedInVisitor } from '../../helpers/request'

/////////////////
export type FetchMfaBackupCodesRequest = {
    mfa_grant?: string
}

/////////////////
///////////////// Errors specific to this request
/////////////////

/////////////////
///////////////// Success and Error Responses
/////////////////
export type FetchMfaBackupCodesSuccessResponse = {
    backup_codes: string[]
}

export type FetchMfaBackupCodesErrorResponse =
    | MfaNotEnabledErrorResponse
    | ActionRequiresMfaResponse
    | UnauthorizedResponse
    | UnexpectedErrorResponse
    | EmailNotConfirmedResponse

/////////////////
///////////////// Visitor
/////////////////
export type FetchMfaBackupCodesVisitor = LoggedInVisitor & {
    success: (data: FetchMfaBackupCodesSuccessResponse) => void
    mfaNotEnabled?: (error: MfaNotEnabledErrorResponse) => void
    actionRequiresMfa?: (error: ActionRequiresMfaResponse) => void
}

/////////////////
///////////////// The actual Request
/////////////////
export type FetchMfaBackupCodesFn = ReturnType<typeof fetchMfaBackupCodes>

export const fetchMfaBackupCodes =
    (authUrl: string) =>
    async (request: FetchMfaBackupCodesRequest = {}) => {
        return makeRequest<
            FetchMfaBackupCodesVisitor,
            FetchMfaBackupCodesErrorResponse,
            FetchMfaBackupCodesSuccessResponse
        >({
            authUrl,
            path: '/mfa/backup_codes',
            method: 'POST',
            body: request.mfa_grant ? { mfa_grant: request.mfa_grant } : {},
            parseResponseAsJson: true,
            responseToSuccessHandler: (response, visitor) => {
                return () => visitor.success(response)
            },
            responseToErrorHandler: (error, visitor) => {
                const { error_code: errorCode } = error
                switch (errorCode) {
                    case ErrorCode.MfaNotEnabled:
                        return getVisitorOrUndefined(visitor.mfaNotEnabled, error)
                    case ErrorCode.ActionRequiresMfa:
                        return getVisitorOrUndefined(visitor.actionRequiresMfa, error)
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
        success: async (data) => {
            console.log('Fetched backup codes successfully', data)
        },
        mfaNotEnabled: (error) => {
            console.log('MFA not enabled', error)
        },
        actionRequiresMfa: (error) => {
            console.log('Action requires MFA', error)
        },
    })
}
