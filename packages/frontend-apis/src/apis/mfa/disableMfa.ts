import { getVisitorOrUndefined, unmatchedCase } from '../../helpers/error_utils'
import {
    ActionRequiresMfaResponse,
    EmailNotConfirmedResponse,
    ErrorCode,
    GenericErrorResponse,
    IncorrectMfaCodeErrorResponse,
    MfaAccountLockedErrorResponse,
    UnauthorizedResponse,
    UnexpectedErrorResponse,
} from '../../helpers/errors'
import { LoggedInVisitor, makeRequest } from '../../helpers/request'

/////////////////
export type MfaDisableRequest = {
    mfa_grant?: string
}

/////////////////
///////////////// Errors specific to this request
/////////////////
export interface MfaAlreadyDisabledResponse extends GenericErrorResponse {
    error_code: ErrorCode.ActionAlreadyComplete
    user_facing_error: string
}

/////////////////
///////////////// Success and Error Responses
/////////////////
export type MfaDisableErrorResponse =
    | MfaAlreadyDisabledResponse
    | ActionRequiresMfaResponse
    | MfaAccountLockedErrorResponse
    | IncorrectMfaCodeErrorResponse
    | UnauthorizedResponse
    | UnexpectedErrorResponse
    | EmailNotConfirmedResponse

/////////////////
///////////////// Visitor
/////////////////
export type MfaDisableVisitor = LoggedInVisitor & {
    success: () => void
    alreadyDisabled?: (error: MfaAlreadyDisabledResponse) => void
    actionRequiresMfa?: (error: ActionRequiresMfaResponse) => void
    accountLocked?: (error: MfaAccountLockedErrorResponse) => void
    invalidCode?: (error: IncorrectMfaCodeErrorResponse) => void
}

/////////////////
///////////////// The actual Request
/////////////////
export type DisableMfaFn = ReturnType<typeof disableMfa>

export const disableMfa =
    (authUrl: string) =>
    async (request: MfaDisableRequest = {}) => {
        return makeRequest<MfaDisableVisitor, MfaDisableErrorResponse>({
            authUrl,
            path: '/mfa_disable',
            method: 'POST',
            body: request.mfa_grant ? { mfa_grant: request.mfa_grant } : {},
            responseToSuccessHandler: (visitor) => {
                return async () => await visitor.success()
            },
            responseToErrorHandler: (error, visitor) => {
                const { error_code: errorCode } = error
                switch (errorCode) {
                    case ErrorCode.ActionAlreadyComplete:
                        return getVisitorOrUndefined(visitor.alreadyDisabled, error)
                    case ErrorCode.ActionRequiresMfa:
                        return getVisitorOrUndefined(visitor.actionRequiresMfa, error)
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
    const apiCall = disableMfa('https://auth.example.com')
    const response = await apiCall()

    response.handle({
        success: async () => {
            console.log('MFA enabled')
        },
        alreadyDisabled: (error) => {
            console.log('MFA already disabled', error)
        },
    })
}
