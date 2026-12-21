const BASE_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  token?: string
}

// Pure: maps an HTTP status + raw error body to a normalized ApiError.
export function parseErrorBody(status: number, body: unknown): ApiError {
  const message = (body as { message?: unknown } | null)?.message
  if (Array.isArray(message)) {
    return new ApiError(status, message.join('. '))
  }
  if (typeof message === 'string' && message.length > 0) {
    return new ApiError(status, message)
  }
  return new ApiError(status, `Request failed (${status})`)
}

export async function apiFetch<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = 'GET', body, token } = options

  let response: Response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(0, 'Could not reach the server. Is it running?')
  }

  if (!response.ok) {
    let errorBody: unknown = null
    try {
      errorBody = await response.json()
    } catch {
      // non-JSON error body, keep the default message
    }
    throw parseErrorBody(response.status, errorBody)
  }

  if (response.status === 204) {
    return undefined as T
  }

  try {
    return (await response.json()) as T
  } catch {
    // ok response with an empty body (e.g. DELETE returning 200)
    return undefined as T
  }
}
