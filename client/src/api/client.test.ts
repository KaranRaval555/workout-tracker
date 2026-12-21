import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiFetch, ApiError, parseErrorBody } from './client'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const fetchMock = vi.fn<typeof fetch>()

afterEach(() => {
  vi.unstubAllGlobals()
  fetchMock.mockReset()
})

describe('parseErrorBody', () => {
  it('joins an array of messages', () => {
    const error = parseErrorBody(400, { message: ['Password is too weak', 'Username is too short'] })

    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(400)
    expect(error.message).toBe('Password is too weak. Username is too short')
  })

  it('uses a string message as-is', () => {
    const error = parseErrorBody(401, { message: 'Invalid credentials' })

    expect(error.status).toBe(401)
    expect(error.message).toBe('Invalid credentials')
  })

  it('falls back to a status message for other bodies', () => {
    expect(parseErrorBody(500, null).message).toBe('Request failed (500)')
    expect(parseErrorBody(404, { error: 'Not Found' }).message).toBe(
      'Request failed (404)',
    )
    expect(parseErrorBody(502, { message: 42 }).message).toBe(
      'Request failed (502)',
    )
  })
})

describe('apiFetch', () => {
  it('returns parsed JSON for a successful response', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ access_token: 'abc' }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(apiFetch('/auth/login', { method: 'POST' })).resolves.toEqual({
      access_token: 'abc',
    })
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:3000/auth/login',
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('returns undefined for 204 responses', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(apiFetch('/exercises/1', { method: 'DELETE' })).resolves.toBe(
      undefined,
    )
  })

  it('returns undefined when an ok response has an empty body', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(apiFetch('/workouts/1', { method: 'DELETE' })).resolves.toBe(
      undefined,
    )
  })

  it('throws a joined-message ApiError for array error bodies', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ message: ['a', 'b'] }, 400),
    )
    vi.stubGlobal('fetch', fetchMock)

    await expect(apiFetch('/auth/signup')).rejects.toMatchObject({
      status: 400,
      message: 'a. b',
    })
  })

  it('throws an ApiError for 401 responses', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ message: 'Invalid credentials' }, 401),
    )
    vi.stubGlobal('fetch', fetchMock)

    await expect(apiFetch('/auth/login')).rejects.toMatchObject({
      status: 401,
      message: 'Invalid credentials',
    })
  })

  it('throws a default message when the error body is not JSON', async () => {
    fetchMock.mockResolvedValue(
      new Response('<html>oops</html>', {
        status: 500,
        headers: { 'Content-Type': 'text/html' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await expect(apiFetch('/workouts')).rejects.toMatchObject({
      status: 500,
      message: 'Request failed (500)',
    })
  })

  it('throws ApiError(0) when fetch itself fails', async () => {
    fetchMock.mockRejectedValue(new TypeError('network down'))
    vi.stubGlobal('fetch', fetchMock)

    await expect(apiFetch('/workouts')).rejects.toMatchObject({
      status: 0,
      message: 'Could not reach the server. Is it running?',
    })
  })

  it('attaches the Authorization header only when a token is given', async () => {
    fetchMock.mockResolvedValue(jsonResponse([]))
    vi.stubGlobal('fetch', fetchMock)

    await apiFetch('/workouts', { token: 'jwt' })
    const [, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ]
    expect(init.headers).toMatchObject({ Authorization: 'Bearer jwt' })

    fetchMock.mockClear()
    fetchMock.mockResolvedValue(jsonResponse([]))
    await apiFetch('/workouts')
    const [, plain] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ]
    expect(plain.headers).not.toHaveProperty('Authorization')
  })

  it('sets Content-Type only when a body is sent', async () => {
    fetchMock.mockResolvedValue(jsonResponse({}))
    vi.stubGlobal('fetch', fetchMock)

    await apiFetch('/auth/login', { method: 'POST', body: { key: 'x' } })
    const [, withBody] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ]
    expect(withBody.headers).toMatchObject({
      'Content-Type': 'application/json',
    })
    expect(withBody.body).toBe(JSON.stringify({ key: 'x' }))

    fetchMock.mockClear()
    fetchMock.mockResolvedValue(jsonResponse({}))
    await apiFetch('/exercises')
    const [, withoutBody] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ]
    expect(withoutBody.headers).not.toHaveProperty('Content-Type')
    expect(withoutBody.body).toBeUndefined()
  })
})
