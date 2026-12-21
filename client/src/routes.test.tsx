import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from './context/AuthContext'
import { AppRoutes } from './routes'
import { tokenStorage } from './infra/tokenStorage'
import { futureClaims, makeJwt } from './test/jwtFactory'

vi.mock('./api/workouts', () => ({
  listWorkouts: vi.fn(),
  getWorkout: vi.fn(),
  createWorkout: vi.fn(),
  updateWorkout: vi.fn(),
  deleteWorkout: vi.fn(),
  addExerciseToWorkout: vi.fn(),
  listWorkoutExercises: vi.fn(),
  removeExerciseFromWorkout: vi.fn(),
  listWorkoutSets: vi.fn(),
  addSet: vi.fn(),
  updateSet: vi.fn(),
  deleteSet: vi.fn(),
}))
vi.mock('./api/exercises', () => ({
  listExercises: vi.fn(),
  getExercise: vi.fn(),
  createExercise: vi.fn(),
  updateExercise: vi.fn(),
  deleteExercise: vi.fn(),
}))

import { getWorkout, listWorkoutExercises, listWorkoutSets, listWorkouts } from './api/workouts'
import { listExercises } from './api/exercises'

const getWorkoutMock = vi.mocked(getWorkout)
const listWorkoutsMock = vi.mocked(listWorkouts)
const linkedMock = vi.mocked(listWorkoutExercises)
const setsMock = vi.mocked(listWorkoutSets)
const libraryMock = vi.mocked(listExercises)

function renderRoutes(initialPath: string) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
  listWorkoutsMock.mockResolvedValue([])
  libraryMock.mockResolvedValue([])
  setsMock.mockResolvedValue([])
})

describe('AppRoutes', () => {
  it('redirects unauthenticated visitors from / to the login page', async () => {
    renderRoutes('/')

    expect(
      await screen.findByRole('heading', { name: 'Welcome back' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument()
  })

  it('redirects unauthenticated visitors from /workouts to login', async () => {
    renderRoutes('/workouts')

    expect(
      await screen.findByRole('heading', { name: 'Welcome back' }),
    ).toBeInTheDocument()
  })

  it('renders the dashboard for an authenticated session', async () => {
    tokenStorage.write(makeJwt(futureClaims({ username: 'karan' })))

    renderRoutes('/')

    expect(await screen.findByText('Welcome back, karan')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /log out/i })).toBeInTheDocument()
  })

  it('redirects authenticated visitors away from /login', async () => {
    tokenStorage.write(makeJwt(futureClaims()))

    renderRoutes('/login')

    expect(await screen.findByRole('heading', { name: 'Stats' })).toBeInTheDocument()
  })

  it('shows the 404 page for unknown routes', async () => {
    renderRoutes('/nope')

    expect(await screen.findByText('Page not found')).toBeInTheDocument()
  })

  it('redirects unauthenticated visitors from /workouts/:id to login', async () => {
    renderRoutes('/workouts/7')

    expect(
      await screen.findByRole('heading', { name: 'Welcome back' }),
    ).toBeInTheDocument()
  })

  it('renders the workout detail page for an authenticated session', async () => {
    tokenStorage.write(makeJwt(futureClaims()))
    libraryMock.mockResolvedValue([])
    linkedMock.mockResolvedValue([])
    setsMock.mockResolvedValue([])
    getWorkoutMock.mockResolvedValue({
      id: 7,
      user_id: 1,
      name: 'Push day',
      performed_at: '2026-10-01T00:00:00.000Z',
    })

    renderRoutes('/workouts/7')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Push day' }),
    ).toBeInTheDocument()
  })
})
