import { describe, expect, it } from 'vitest'
import {
  initialSessionState,
  sessionReducer,
  type SessionAction,
} from './sessionReducer'

const TOKEN = 'header.payload.signature'

const restored = (token: string | null): SessionAction => ({
  type: 'session/restored',
  token,
})
const established: SessionAction = { type: 'session/established', token: TOKEN }
const ended: SessionAction = { type: 'session/ended' }

describe('initialSessionState', () => {
  it('starts in loading with no token', () => {
    expect(initialSessionState).toEqual({ status: 'loading', token: null })
  })
})

describe('sessionReducer', () => {
  it('moves to authenticated when a valid token is restored', () => {
    expect(sessionReducer(initialSessionState, restored(TOKEN))).toEqual({
      status: 'authenticated',
      token: TOKEN,
    })
  })

  it('moves to anonymous when no token is restored', () => {
    expect(sessionReducer(initialSessionState, restored(null))).toEqual({
      status: 'anonymous',
      token: null,
    })
  })

  it('moves to authenticated when a login establishes a session', () => {
    expect(sessionReducer(initialSessionState, established)).toEqual({
      status: 'authenticated',
      token: TOKEN,
    })
  })

  it('clears the token when the session ends', () => {
    const authed = sessionReducer(initialSessionState, established)

    expect(sessionReducer(authed, ended)).toEqual({
      status: 'anonymous',
      token: null,
    })
  })

  it('logout from loading resolves to anonymous', () => {
    expect(sessionReducer(initialSessionState, ended)).toEqual({
      status: 'anonymous',
      token: null,
    })
  })

  it('never pairs anonymous status with a token', () => {
    const authed = sessionReducer(initialSessionState, established)
    const next = sessionReducer(authed, restored(null))

    expect(next.status).toBe('anonymous')
    expect(next.token).toBeNull()
  })

  it('does not mutate the previous state', () => {
    const before = sessionReducer(initialSessionState, established)
    const snapshot = { ...before }

    sessionReducer(before, ended)

    expect(before).toEqual(snapshot)
  })
})
