import { render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { AuthProvider } from '../context/AuthContext'
import { tokenStorage } from '../infra/tokenStorage'
import { futureClaims, makeJwt } from '../test/jwtFactory'
import DashboardPage from './DashboardPage'
import NotFoundPage from './NotFoundPage'

vi.mock('../api/workouts', () => ({
  listWorkouts: vi.fn(),
  listWorkoutSets: vi.fn(),
}))
vi.mock('../api/exercises', () => ({
  listExercises: vi.fn(),
}))

import { listWorkoutSets, listWorkouts } from '../api/workouts'
import { listExercises } from '../api/exercises'

function workout(id: number, name: string, performed_at: string) {
  return { id, user_id: 7, name, performed_at }
}

function daysAgo(n: number): string {
  return new Date(Date.now() - n * 86_400_000).toISOString()
}

function set(weight: string, reps: number) {
  return {
    id: Math.floor(Math.random() * 1_000_000),
    workout_id: 1,
    exercise_id: 1,
    set_number: 1,
    weight,
    reps,
    rpe: null,
    created_at: '2026-10-01T00:00:00.000Z',
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
  tokenStorage.write(makeJwt(futureClaims({ username: 'karan' })))
  vi.mocked(listWorkouts).mockResolvedValue([])
  vi.mocked(listWorkoutSets).mockResolvedValue([])
  vi.mocked(listExercises).mockResolvedValue([])
})

function renderDashboard() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <DashboardPage />
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('DashboardPage', () => {
  it('greets the signed-in user', () => {
    renderDashboard()

    expect(screen.getByText('Welcome back, karan')).toBeInTheDocument()
  })

  it('links the feature cards to their routes without a coming-soon badge', () => {
    renderDashboard()

    const hrefs = screen
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'))
    expect(hrefs).toContain('/workouts')
    expect(hrefs).toContain('/exercises')
    expect(screen.queryByText('Coming soon')).toBeNull()
  })

  it('shows a loading state while recent workouts load', () => {
    vi.mocked(listWorkouts).mockReturnValue(new Promise(() => {}))

    renderDashboard()

    expect(screen.getByRole('status')).toHaveTextContent('Loading')
  })

  it('lists the five most recent workouts newest first with detail links', async () => {
    vi.mocked(listWorkouts).mockResolvedValue([
      workout(3, 'Oldest', '2026-08-01T00:00:00.000Z'),
      workout(1, 'Newest', '2026-10-03T00:00:00.000Z'),
      workout(5, 'Second', '2026-10-02T00:00:00.000Z'),
      workout(2, 'Middle', '2026-09-01T00:00:00.000Z'),
      workout(4, 'Third', '2026-09-15T00:00:00.000Z'),
      workout(6, 'Fourth', '2026-09-10T00:00:00.000Z'),
      workout(7, 'Fifth', '2026-08-15T00:00:00.000Z'),
    ])

    renderDashboard()
    const heading = await screen.findByRole('heading', {
      name: 'Recent workouts',
    })
    const section = heading.closest('section')
    expect(section).not.toBeNull()

    const links = within(section as HTMLElement).getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/workouts/1',
      '/workouts/5',
      '/workouts/4',
      '/workouts/6',
      '/workouts/2',
    ])
    expect(within(section as HTMLElement).getByText('Newest')).toBeInTheDocument()
    expect(within(section as HTMLElement).queryByText('Oldest')).toBeNull()
  })

  it('shows an empty state when there are no workouts yet', async () => {
    renderDashboard()

    expect(await screen.findByText('No workouts yet')).toBeInTheDocument()
  })

  it('keeps the dashboard usable when recent workouts fail to load', async () => {
    vi.mocked(listWorkouts).mockRejectedValue(
      new ApiError(500, 'Server exploded'),
    )

    renderDashboard()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Server exploded',
    )
    expect(screen.getByText('Welcome back, karan')).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.queryByRole('status')).toBeNull(),
    )
  })

  it('shows stat tiles with session and library counts', async () => {
    vi.mocked(listWorkouts).mockResolvedValue([
      workout(1, 'A', daysAgo(1)),
      workout(2, 'B', daysAgo(10)),
      workout(3, 'C', daysAgo(40)),
    ])
    vi.mocked(listExercises).mockResolvedValue([
      { id: 1, user_id: null, name: 'Bench', target_muscle: 'Chest', created_at: 'x' },
      { id: 2, user_id: null, name: 'Squat', target_muscle: 'Quads', created_at: 'x' },
    ])

    renderDashboard()
    const heading = await screen.findByRole('heading', { name: 'Stats' })
    const section = heading.closest('section')
    expect(section).not.toBeNull()
    const stats = within(section as HTMLElement)

    await waitFor(() => {
      expect(stats.getByText('3')).toBeInTheDocument()
    })
    expect(stats.getByText('1')).toBeInTheDocument()
    expect(stats.getByText('0.5')).toBeInTheDocument()
    expect(stats.getByText('2')).toBeInTheDocument()
    expect(stats.getByText('Sessions')).toBeInTheDocument()
    expect(stats.getByText('Recent volume')).toBeInTheDocument()
  })

  it('loads recent sets and volume for the latest sessions', async () => {
    vi.mocked(listWorkouts).mockResolvedValue([
      workout(1, 'A', daysAgo(1)),
      workout(2, 'B', daysAgo(2)),
    ])
    vi.mocked(listWorkoutSets).mockImplementation((id: number) =>
      Promise.resolve(
        id === 1
          ? [set('100.50', 8), set('50', 10)]
          : [set('20', 5)],
      ),
    )

    renderDashboard()
    const heading = await screen.findByRole('heading', { name: 'Stats' })
    const section = heading.closest('section')
    const stats = within(section as HTMLElement)

    expect(await stats.findByText('1404 kg')).toBeInTheDocument()
    expect(stats.getByText('3')).toBeInTheDocument()
    expect(listWorkoutSets).toHaveBeenCalledWith(1, expect.any(String))
    expect(listWorkoutSets).toHaveBeenCalledWith(2, expect.any(String))
  })

  it('degrades to placeholder tiles when sets fail to load', async () => {
    vi.mocked(listWorkouts).mockResolvedValue([
      workout(1, 'A', daysAgo(1)),
      workout(2, 'B', daysAgo(2)),
    ])
    vi.mocked(listWorkoutSets).mockRejectedValue(
      new ApiError(500, 'sets exploded'),
    )

    renderDashboard()
    const heading = await screen.findByRole('heading', { name: 'Stats' })
    const section = heading.closest('section')
    const stats = within(section as HTMLElement)

    expect(await stats.findAllByText('2')).toHaveLength(2)
    expect(stats.getAllByText('—')).toHaveLength(2)
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByText('Welcome back, karan')).toBeInTheDocument()
  })
})

describe('stub pages', () => {
  it('NotFoundPage shows 404 with a home link', () => {
    render(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>,
    )

    expect(screen.getByText('Page not found')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back home' })).toHaveAttribute(
      'href',
      '/',
    )
  })
})
