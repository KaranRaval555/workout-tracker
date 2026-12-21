import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { listWorkouts } from '../api/workouts'
import { AuthProvider } from '../context/AuthContext'
import { tokenStorage } from '../infra/tokenStorage'
import { futureClaims, makeJwt } from '../test/jwtFactory'
import { useResource } from './useResource'

vi.mock('../api/workouts', () => ({ listWorkouts: vi.fn() }))

const listMock = vi.mocked(listWorkouts)

function workout(id: number) {
  return {
    id,
    user_id: 7,
    name: `Workout ${id}`,
    performed_at: '2026-10-01T00:00:00.000Z',
  }
}

function wrapper({ children }: { children: ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>
}

beforeEach(() => {
  listMock.mockReset()
  localStorage.clear()
})

function setup() {
  tokenStorage.write(makeJwt(futureClaims()))
  return renderHook(
    () => useResource((token) => listWorkouts(token)),
    { wrapper },
  )
}

describe('useResource', () => {
  it('starts loading, then becomes ready with the fetched data', async () => {
    const rows = [workout(1)]
    listMock.mockResolvedValue(rows)

    const { result } = setup()

    expect(result.current.state).toEqual({ status: 'loading' })
    await waitFor(() =>
      expect(result.current.state).toEqual({
        status: 'ready',
        data: rows,
      }),
    )
    expect(listMock).toHaveBeenCalledWith(expect.any(String))
    expect(listMock).toHaveBeenCalledTimes(1)
  })

  it('stores the raw error and keeps the session on a non-401 failure', async () => {
    const error = new ApiError(500, 'server exploded')
    listMock.mockRejectedValue(error)

    const { result } = setup()

    await waitFor(() =>
      expect(result.current.state).toEqual({ status: 'error', error }),
    )
    expect(tokenStorage.read()).not.toBeNull()
  })

  it('logs out when the request fails with 401', async () => {
    listMock.mockRejectedValue(new ApiError(401, 'Unauthorized'))

    const { result } = setup()

    await waitFor(() =>
      expect(result.current.state.status).toBe('error'),
    )
    expect(tokenStorage.read()).toBeNull()
  })

  it('refetches on reload()', async () => {
    listMock.mockResolvedValue([workout(1)])
    const { result } = setup()
    await waitFor(() => expect(result.current.state.status).toBe('ready'))

    listMock.mockResolvedValue([workout(1), workout(2)])
    act(() => result.current.reload())

    await waitFor(() =>
      expect(
        (result.current.state as { data: unknown[] }).data,
      ).toHaveLength(2),
    )
    expect(listMock).toHaveBeenCalledTimes(2)
  })

  it('applies a pure mutate updater to ready data', async () => {
    listMock.mockResolvedValue([workout(1)])
    const { result } = setup()
    await waitFor(() => expect(result.current.state.status).toBe('ready'))

    act(() => result.current.mutate((rows) => [...rows, workout(2)]))

    expect(result.current.state).toEqual({
      status: 'ready',
      data: [workout(1), workout(2)],
    })
  })

  it('ignores mutate while still loading', () => {
    listMock.mockResolvedValue([])
    const { result } = setup()

    act(() => result.current.mutate((rows) => rows))

    expect(result.current.state).toEqual({ status: 'loading' })
  })
})
