import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  addExerciseToWorkout,
  addSet,
  createWorkout,
  deleteSet,
  deleteWorkout,
  getWorkout,
  listWorkoutExercises,
  listWorkoutSets,
  listWorkouts,
  removeExerciseFromWorkout,
  updateSet,
  updateWorkout,
} from './workouts'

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

describe('workouts api', () => {
  it('listWorkouts GETs /workouts with the bearer token', async () => {
    const rows = [
      { id: 1, user_id: 7, name: 'Push day', performed_at: '2026-10-01' },
    ]
    fetchMock.mockResolvedValue(jsonResponse(rows))
    vi.stubGlobal('fetch', fetchMock)

    await expect(listWorkouts('jwt')).resolves.toEqual(rows)

    const [url, init] = lastCall()
    expect(url).toBe('http://localhost:3000/workouts')
    expect(init.method).toBe('GET')
    expect(init.headers).toMatchObject({ Authorization: 'Bearer jwt' })
  })

  it('getWorkout GETs /workouts/:id', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ id: 9, user_id: 7, name: 'Legs', performed_at: 'x' }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await getWorkout(9, 'jwt')

    const [url] = lastCall()
    expect(url).toBe('http://localhost:3000/workouts/9')
  })

  it('createWorkout POSTs the name and resolves the created row', async () => {
    const row = { id: 3, user_id: 7, name: 'Pull day', performed_at: 'now' }
    fetchMock.mockResolvedValue(jsonResponse(row, 201))
    vi.stubGlobal('fetch', fetchMock)

    await expect(
      createWorkout({ name: 'Pull day' }, 'jwt'),
    ).resolves.toEqual(row)

    const [url, init] = lastCall()
    expect(url).toBe('http://localhost:3000/workouts')
    expect(init.method).toBe('POST')
    expect(init.body).toBe(JSON.stringify({ name: 'Pull day' }))
  })

  it('updateWorkout PATCHes the new name', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ id: 9, name: 'New name' }))
    vi.stubGlobal('fetch', fetchMock)

    await updateWorkout(9, { name: 'New name' }, 'jwt')

    const [url, init] = lastCall()
    expect(url).toBe('http://localhost:3000/workouts/9')
    expect(init.method).toBe('PATCH')
    expect(init.body).toBe(JSON.stringify({ name: 'New name' }))
  })

  it('deleteWorkout DELETEs and resolves undefined for the 200 empty body', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(deleteWorkout(9, 'jwt')).resolves.toBeUndefined()

    const [url, init] = lastCall()
    expect(url).toBe('http://localhost:3000/workouts/9')
    expect(init.method).toBe('DELETE')
  })

  it('addExerciseToWorkout POSTs exercise_id', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ message: 'Exercise added to workout' }, 201),
    )
    vi.stubGlobal('fetch', fetchMock)

    await expect(addExerciseToWorkout(9, 4, 'jwt')).resolves.toEqual({
      message: 'Exercise added to workout',
    })

    const [url, init] = lastCall()
    expect(url).toBe('http://localhost:3000/workouts/9/exercises')
    expect(init.method).toBe('POST')
    expect(init.body).toBe(JSON.stringify({ exercise_id: 4 }))
  })

  it('listWorkoutExercises GETs /workouts/:id/exercises', async () => {
    fetchMock.mockResolvedValue(jsonResponse([]))
    vi.stubGlobal('fetch', fetchMock)

    await listWorkoutExercises(9, 'jwt')

    const [url] = lastCall()
    expect(url).toBe('http://localhost:3000/workouts/9/exercises')
  })

  it('removeExerciseFromWorkout DELETEs the link', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(removeExerciseFromWorkout(9, 4, 'jwt')).resolves.toBeUndefined()

    const [url, init] = lastCall()
    expect(url).toBe('http://localhost:3000/workouts/9/exercises/4')
    expect(init.method).toBe('DELETE')
  })

  it('listWorkoutSets GETs /workouts/:id/sets', async () => {
    fetchMock.mockResolvedValue(jsonResponse([]))
    vi.stubGlobal('fetch', fetchMock)

    await listWorkoutSets(9, 'jwt')

    const [url] = lastCall()
    expect(url).toBe('http://localhost:3000/workouts/9/sets')
  })

  it('addSet POSTs the set payload and resolves the row', async () => {
    const row = {
      id: 11,
      workout_id: 9,
      exercise_id: 4,
      set_number: 1,
      weight: '100.00',
      reps: 8,
      rpe: null,
      created_at: 'x',
    }
    fetchMock.mockResolvedValue(jsonResponse(row, 201))
    vi.stubGlobal('fetch', fetchMock)

    const input = { exercise_id: 4, set_number: 1, weight: 100, reps: 8 }
    await expect(addSet(9, input, 'jwt')).resolves.toEqual(row)

    const [url, init] = lastCall()
    expect(url).toBe('http://localhost:3000/workouts/9/sets')
    expect(init.method).toBe('POST')
    expect(init.body).toBe(JSON.stringify(input))
  })

  it('updateSet PATCHes weight and reps on /sets/:id', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ id: 11, weight: '95.00', reps: 6 }))
    vi.stubGlobal('fetch', fetchMock)

    await updateSet(11, { weight: 95, reps: 6 }, 'jwt')

    const [url, init] = lastCall()
    expect(url).toBe('http://localhost:3000/sets/11')
    expect(init.method).toBe('PATCH')
    expect(init.body).toBe(JSON.stringify({ weight: 95, reps: 6 }))
  })

  it('deleteSet DELETEs /sets/:id and resolves undefined', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(deleteSet(11, 'jwt')).resolves.toBeUndefined()

    const [url, init] = lastCall()
    expect(url).toBe('http://localhost:3000/sets/11')
    expect(init.method).toBe('DELETE')
  })
})
