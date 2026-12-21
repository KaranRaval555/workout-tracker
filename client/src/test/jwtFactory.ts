export interface TestClaims {
  sub: number
  username: string
  email: string
  exp: number
}

export function toBase64Url(text: string): string {
  const binary = btoa(
    encodeURIComponent(text).replace(
      /%([0-9A-F]{2})/g,
      (_, hex: string) => String.fromCharCode(Number.parseInt(hex, 16)),
    ),
  )
  return binary
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

function segmentOf(payload: unknown): string {
  return toBase64Url(JSON.stringify(payload))
}

export function makeJwt(payload: object): string {
  return `${segmentOf({ alg: 'HS256', typ: 'JWT' })}.${segmentOf(payload)}.signature`
}

export function futureClaims(
  overrides: Partial<TestClaims> = {},
): TestClaims {
  return {
    sub: 1,
    username: 'tester',
    email: 'tester@example.com',
    exp: Math.floor(Date.now() / 1000) + 3600,
    ...overrides,
  }
}

export function expiredClaims(
  overrides: Partial<TestClaims> = {},
): TestClaims {
  return {
    ...futureClaims(),
    exp: Math.floor(Date.now() / 1000) - 60,
    ...overrides,
  }
}
