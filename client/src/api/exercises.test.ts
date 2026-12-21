import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createExercise,
  deleteExercise,
  getExercise,
  listExercises,
  updateExercise,
} from './exercises'

const fetchMock = vi.fn<typeof fetch>()

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
  fetchMock.mockReset()
})

function lastCall(): [string, RequestInit] {
  return fetchMock.mock.calls.at(-1) as unknown as [string, RequestInit]
}

describe('exercises api', () => {
  it('listExercises GETs /exercises with the bearer token', async () => {
    const rows = [{ id: 1, name: 'Bench Press', target_muscle: 'Chest' }]
    fetchMock.mockResolvedValue(jsonResponse(rows))
    vi.stubGlobal('fetch', fetchMock)

    await expect(listExercises('jwt')).resolves.toEqual(rows)

    const [url, init] = lastCall()
    expect(url).toBe('http://localhost:3000/exercises')
    expect(init.headers).toMatchObject({ Authorization: 'Bearer jwt' })
  })

  it('getExercise GETs /exercises/:id', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ id: 3, name: 'Squat' }))
    vi.stubGlobal('fetch', fetchMock)

    await getExercise(3, 'jwt')

    const [url] = lastCall()
    expect(url).toBe('http://localhost:3000/exercises/3')
  })

  it('createExercise POSTs name and target_muscle, resolving {message}', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: 'Exercise added' }, 201))
    vi.stubGlobal('fetch', fetchMock)

    const input = { name: 'Row', target_muscle: 'Back' }
    await expect(createExercise(input, 'jwt')).resolves.toEqual({
      message: 'Exercise added',
    })

    const [url, init] = lastCall()
    expect(url).toBe('http://localhost:3000/exercises')
    expect(init.method).toBe('POST')
    expect(init.body).toBe(JSON.stringify(input))
  })

  it('updateExercise PATCHes both fields and resolves the row', async () => {
    const row = { id: 3, name: 'Back Squat', target_muscle: 'Quads' }
    fetchMock.mockResolvedValue(jsonResponse(row))
    vi.stubGlobal('fetch', fetchMock)

    await expect(
      updateExercise(3, { name: 'Back Squat', target_muscle: 'Quads' }, 'jwt'),
    ).resolves.toEqual(row)

    const [url, init] = lastCall()
    expect(url).toBe('http://localhost:3000/exercises/3')
    expect(init.method).toBe('PATCH')
  })

  it('deleteExercise DELETEs and resolves undefined for the 204', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(deleteExercise(3, 'jwt')).resolves.toBeUndefined()

    const [url, init] = lastCall()
    expect(url).toBe('http://localhost:3000/exercises/3')
    expect(init.method).toBe('DELETE')
  })
})
