import { afterEach, describe, expect, it, vi } from 'vitest'
import { login, signup } from './auth'

const fetchMock = vi.fn<typeof fetch>()

afterEach(() => {
  vi.unstubAllGlobals()
  fetchMock.mockReset()
})

describe('auth api', () => {
  it('signup POSTs to /auth/signup with the payload', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ message: 'ok' }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const input = {
      username: 'karan',
      email: 'karan@example.com',
      password: 'Abcdefg1!x',
    }
    await expect(signup(input)).resolves.toEqual({ message: 'ok' })

    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ]
    expect(url).toBe('http://localhost:3000/auth/signup')
    expect(init.method).toBe('POST')
    expect(init.body).toBe(JSON.stringify(input))
  })

  it('login POSTs to /auth/login with key and password', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ access_token: 'jwt' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await expect(
      login({ key: 'karan', password: 'secret' }),
    ).resolves.toEqual({ access_token: 'jwt' })

    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ]
    expect(url).toBe('http://localhost:3000/auth/login')
    expect(init.method).toBe('POST')
    expect(init.body).toBe(JSON.stringify({ key: 'karan', password: 'secret' }))
  })
})
