import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { expiredClaims, futureClaims, makeJwt } from '../test/jwtFactory'
import { AuthProvider, useAuth } from './AuthContext'

vi.mock('../api/auth', () => ({
  login: vi.fn(),
  signup: vi.fn(),
}))

import { login as loginApi, signup as signupApi } from '../api/auth'

const loginMock = vi.mocked(loginApi)
const signupMock = vi.mocked(signupApi)

const wrapper = ({ children }: { children: ReactNode }) => (
  <AuthProvider>{children}</AuthProvider>
)

function renderAuth() {
  return renderHook(() => useAuth(), { wrapper })
}

beforeEach(() => {
  loginMock.mockReset()
  signupMock.mockReset()
  localStorage.clear()
})

describe('AuthProvider bootstrap', () => {
  it('resolves to anonymous with empty storage', async () => {
    const { result } = renderAuth()

    await waitFor(() => expect(result.current.status).toBe('anonymous'))
    expect(result.current.token).toBeNull()
    expect(result.current.user).toBeNull()
  })

  it('restores a valid stored token', async () => {
    localStorage.setItem('wt_token', makeJwt(futureClaims()))
    const { result } = renderAuth()

    await waitFor(() => expect(result.current.status).toBe('authenticated'))
    expect(result.current.token).not.toBeNull()
    expect(result.current.user).toEqual({
      id: 1,
      username: 'tester',
      email: 'tester@example.com',
    })
  })

  it('ignores and clears an expired stored token', async () => {
    localStorage.setItem('wt_token', makeJwt(expiredClaims()))
    const { result } = renderAuth()

    await waitFor(() => expect(result.current.status).toBe('anonymous'))
    expect(localStorage.getItem('wt_token')).toBeNull()
  })

  it('ignores a garbage stored token', async () => {
    localStorage.setItem('wt_token', 'not-a-jwt')
    const { result } = renderAuth()

    await waitFor(() => expect(result.current.status).toBe('anonymous'))
    expect(localStorage.getItem('wt_token')).toBeNull()
  })
})

describe('login', () => {
  it('stores the token and authenticates on success', async () => {
    const token = makeJwt(futureClaims({ sub: 9 }))
    loginMock.mockResolvedValue({ access_token: token })
    const { result } = renderAuth()
    await waitFor(() => expect(result.current.status).toBe('anonymous'))

    await result.current.login('tester', 'secret')

    expect(loginMock).toHaveBeenCalledWith({
      key: 'tester',
      password: 'secret',
    })
    await waitFor(() => expect(result.current.status).toBe('authenticated'))
    expect(result.current.user?.id).toBe(9)
    expect(localStorage.getItem('wt_token')).toBe(token)
  })

  it('propagates API errors without changing the session', async () => {
    loginMock.mockRejectedValue(new Error('Invalid credentials'))
    const { result } = renderAuth()
    await waitFor(() => expect(result.current.status).toBe('anonymous'))

    await expect(result.current.login('tester', 'nope')).rejects.toThrow(
      'Invalid credentials',
    )
    expect(result.current.status).toBe('anonymous')
  })

  it('rejects a token the server should never have issued', async () => {
    loginMock.mockResolvedValue({ access_token: 'garbage' })
    const { result } = renderAuth()
    await waitFor(() => expect(result.current.status).toBe('anonymous'))

    await expect(result.current.login('tester', 'x')).rejects.toThrow(
      /invalid session token/,
    )
    expect(result.current.status).toBe('anonymous')
    expect(localStorage.getItem('wt_token')).toBeNull()
  })
})

describe('signup', () => {
  it('creates the account then logs in', async () => {
    const token = makeJwt(futureClaims({ sub: 42 }))
    signupMock.mockResolvedValue({ message: 'ok' })
    loginMock.mockResolvedValue({ access_token: token })
    const { result } = renderAuth()
    await waitFor(() => expect(result.current.status).toBe('anonymous'))

    await result.current.signup({
      username: 'newbie',
      email: 'newbie@example.com',
      password: 'Abcdefg1!x',
    })

    expect(signupMock).toHaveBeenCalledWith({
      username: 'newbie',
      email: 'newbie@example.com',
      password: 'Abcdefg1!x',
    })
    expect(loginMock).toHaveBeenCalledWith({
      key: 'newbie',
      password: 'Abcdefg1!x',
    })
    await waitFor(() => expect(result.current.status).toBe('authenticated'))
    expect(result.current.user?.id).toBe(42)
  })
})

describe('logout', () => {
  it('clears storage and returns to anonymous', async () => {
    localStorage.setItem('wt_token', makeJwt(futureClaims()))
    const { result } = renderAuth()
    await waitFor(() => expect(result.current.status).toBe('authenticated'))

    result.current.logout()

    await waitFor(() => expect(result.current.status).toBe('anonymous'))
    expect(result.current.token).toBeNull()
    expect(localStorage.getItem('wt_token')).toBeNull()
  })
})
