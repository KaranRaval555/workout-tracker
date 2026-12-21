import { describe, expect, it } from 'vitest'
import { ApiError } from '../api/client'
import { describeApiError, describeAuthError, isSessionExpired } from './errors'

describe('describeAuthError', () => {
  it('passes through an ApiError message on login', () => {
    const error = new ApiError(401, 'Invalid credentials')

    expect(describeAuthError(error, 'login')).toBe('Invalid credentials')
  })

  it('passes through validation messages on signup', () => {
    const error = new ApiError(400, 'Password is too weak. Username is too short')

    expect(describeAuthError(error, 'signup')).toBe(
      'Password is too weak. Username is too short',
    )
  })

  it('passes through the network message', () => {
    const error = new ApiError(0, 'Could not reach the server. Is it running?')

    expect(describeAuthError(error, 'login')).toBe(
      'Could not reach the server. Is it running?',
    )
  })

  it('maps a signup server failure to the duplicate-account hint', () => {
    const error = new ApiError(500, 'Internal server error')

    expect(describeAuthError(error, 'signup')).toBe(
      'Something went wrong. If you already have an account, try logging in instead.',
    )
  })

  it('passes through a 5xx message on login untouched', () => {
    const error = new ApiError(503, 'Service unavailable')

    expect(describeAuthError(error, 'login')).toBe('Service unavailable')
  })

  it('falls back to a friendly message for unknown errors', () => {
    expect(describeAuthError(new Error('boom'), 'login')).toBe(
      'Something went wrong. Please try again.',
    )
    expect(describeAuthError(undefined, 'signup')).toBe(
      'Something went wrong. Please try again.',
    )
  })
})

describe('isSessionExpired', () => {
  it('is true only for ApiError 401', () => {
    expect(isSessionExpired(new ApiError(401, 'Unauthorized'))).toBe(true)
    expect(isSessionExpired(new ApiError(404, 'Not found'))).toBe(false)
    expect(isSessionExpired(new Error('boom'))).toBe(false)
    expect(isSessionExpired(null)).toBe(false)
  })
})

describe('describeApiError', () => {
  it('passes ApiError messages through', () => {
    expect(describeApiError(new ApiError(400, 'name is too long'))).toBe(
      'name is too long',
    )
    expect(
      describeApiError(
        new ApiError(0, 'Could not reach the server. Is it running?'),
      ),
    ).toBe('Could not reach the server. Is it running?')
  })

  it('explains an expired session on 401', () => {
    expect(describeApiError(new ApiError(401, 'Unauthorized'))).toBe(
      'Your session has expired. Please sign in again.',
    )
  })

  it('falls back to a friendly message for unknown errors', () => {
    expect(describeApiError(new Error('boom'))).toBe(
      'Something went wrong. Please try again.',
    )
  })
})
