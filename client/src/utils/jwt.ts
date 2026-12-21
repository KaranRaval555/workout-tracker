export interface AuthUser {
  id: number
  username: string
  email: string
}

interface JwtPayload {
  sub?: unknown
  username?: unknown
  email?: unknown
  exp?: unknown
}

function isValidPayload(payload: JwtPayload, now: number): payload is JwtPayload & {
  sub: number
  username: string
  email: string
} {
  if (
    typeof payload.sub !== 'number' ||
    typeof payload.username !== 'string' ||
    typeof payload.email !== 'string'
  ) {
    return false
  }
  if (typeof payload.exp !== 'number') {
    return false
  }
  return payload.exp * 1000 > now
}

export function decodeJwtClaims(
  token: string,
  now: number = Date.now(),
): AuthUser | null {
  const segment = token.split('.')[1]
  if (!segment) {
    return null
  }

  try {
    const base64 = segment.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
    const payload = JSON.parse(atob(padded)) as JwtPayload

    if (!isValidPayload(payload, now)) {
      return null
    }

    return {
      id: payload.sub,
      username: payload.username,
      email: payload.email,
    }
  } catch {
    return null
  }
}

export function sanitizeToken(
  token: string | null,
  now: number = Date.now(),
): string | null {
  if (!token) {
    return null
  }
  return decodeJwtClaims(token, now) ? token : null
}
