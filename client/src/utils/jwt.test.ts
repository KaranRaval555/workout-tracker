import { describe, expect, it } from 'vitest'
import { toBase64Url } from '../test/jwtFactory'
import { decodeJwtClaims, sanitizeToken, type AuthUser } from './jwt'

function segmentOf(payload: unknown): string {
  return toBase64Url(JSON.stringify(payload))
}

function jwtOf(payload: unknown): string {
  return `${segmentOf({ alg: 'HS256', typ: 'JWT' })}.${segmentOf(payload)}.sig`
}

const validClaims = {
  sub: 7,
  username: 'karan',
  email: 'karan@example.com',
}

describe('decodeJwtClaims', () => {
  it('decodes a valid token into claims', () => {
    const now = 1_700_000_000_000
    const token = jwtOf({ ...validClaims, exp: Math.floor(now / 1000) + 3600 })

    expect(decodeJwtClaims(token, now)).toEqual<AuthUser>({
      id: 7,
      username: 'karan',
      email: 'karan@example.com',
    })
  })

  it('returns null for an expired token', () => {
    const now = 1_700_000_000_000
    const token = jwtOf({ ...validClaims, exp: Math.floor(now / 1000) - 1 })

    expect(decodeJwtClaims(token, now)).toBeNull()
  })

  it('returns null when exp is exactly now', () => {
    const now = 1_700_000_000_000
    const token = jwtOf({ ...validClaims, exp: Math.floor(now / 1000) })

    expect(decodeJwtClaims(token, now)).toBeNull()
  })

  it('returns null when exp is absent (no expiry claim)', () => {
    expect(decodeJwtClaims(jwtOf(validClaims), Date.now())).toBeNull()
  })

  it('returns null when sub is missing', () => {
    const { sub: _sub, ...withoutSub } = validClaims

    expect(decodeJwtClaims(jwtOf(withoutSub), Date.now())).toBeNull()
  })

  it('returns null when sub is not a number', () => {
    expect(
      decodeJwtClaims(jwtOf({ ...validClaims, sub: '7' }), Date.now()),
    ).toBeNull()
  })

  it('returns null when username is missing', () => {
    const { username: _username, ...withoutUsername } = validClaims

    expect(decodeJwtClaims(jwtOf(withoutUsername), Date.now())).toBeNull()
  })

  it('returns null for a token without a payload segment', () => {
    expect(decodeJwtClaims('not-a-jwt', Date.now())).toBeNull()
  })

  it('returns null when the payload is not JSON', () => {
    const segment = toBase64Url('definitely-not-json')

    expect(decodeJwtClaims(`h.${segment}.s`, Date.now())).toBeNull()
  })

  it('handles unpadded base64url payloads', () => {
    const now = 1_700_000_000_000
    const segment = toBase64Url(
      JSON.stringify({ ...validClaims, exp: Math.floor(now / 1000) + 60 }),
    )

    expect(decodeJwtClaims(`h.${segment}.s`, now)).not.toBeNull()
  })
})

describe('sanitizeToken', () => {
  it('passes a valid token through unchanged', () => {
    const now = 1_700_000_000_000
    const token = jwtOf({ ...validClaims, exp: Math.floor(now / 1000) + 3600 })

    expect(sanitizeToken(token, now)).toBe(token)
  })

  it('drops an expired token', () => {
    const now = 1_700_000_000_000
    const token = jwtOf({ ...validClaims, exp: Math.floor(now / 1000) - 1 })

    expect(sanitizeToken(token, now)).toBeNull()
  })

  it('returns null for null and garbage input', () => {
    expect(sanitizeToken(null, Date.now())).toBeNull()
    expect(sanitizeToken('garbage', Date.now())).toBeNull()
  })
})
