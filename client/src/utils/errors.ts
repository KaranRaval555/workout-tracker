import { ApiError } from '../api/client'

export type AuthErrorContext = 'login' | 'signup'

const GENERIC_ERROR = 'Something went wrong. Please try again.'
const DUPLICATE_ACCOUNT_HINT =
  'Something went wrong. If you already have an account, try logging in instead.'

export function describeAuthError(
  error: unknown,
  context: AuthErrorContext,
): string {
  if (!(error instanceof ApiError)) {
    return GENERIC_ERROR
  }
  if (context === 'signup' && error.status >= 500) {
    return DUPLICATE_ACCOUNT_HINT
  }
  return error.message
}

export function isSessionExpired(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401
}

export function describeApiError(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return GENERIC_ERROR
  }
  if (error.status === 401) {
    return 'Your session has expired. Please sign in again.'
  }
  return error.message
}
