import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { AuthProvider } from '../context/AuthContext'
import { tokenStorage } from '../infra/tokenStorage'
import { futureClaims, makeJwt } from '../test/jwtFactory'
import WorkoutsPage from './WorkoutsPage'

vi.mock('../api/workouts', () => ({
  listWorkouts: vi.fn(),
  createWorkout: vi.fn(),
  deleteWorkout: vi.fn(),
}))

import { createWorkout, deleteWorkout, listWorkouts } from '../api/workouts'

const listMock = vi.mocked(listWorkouts)
const createMock = vi.mocked(createWorkout)
const deleteMock = vi.mocked(deleteWorkout)

const pushDay = {
  id: 1,
  user_id: 7,
  name: 'Push day',
  performed_at: '2026-10-01T00:00:00.000Z',
}

function renderPage() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <WorkoutsPage />
      </AuthProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  listMock.mockReset()
  createMock.mockReset()
  deleteMock.mockReset()
  localStorage.clear()
  tokenStorage.write(makeJwt(futureClaims()))
})

describe('WorkoutsPage', () => {
  it('shows a loading state while the list loads', () => {
    listMock.mockReturnValue(new Promise(() => {}))

    renderPage()

    expect(screen.getByRole('status')).toHaveTextContent('Loading')
  })

  it('renders workouts with a formatted date and detail link', async () => {
    listMock.mockResolvedValue([pushDay])

    renderPage()

    expect(await screen.findByRole('link', { name: 'Push day' })).toHaveAttribute(
      'href',
      '/workouts/1',
    )
    expect(screen.getByText('Oct 1, 2026')).toBeInTheDocument()
  })

  it('shows an empty state when there are no workouts', async () => {
    listMock.mockResolvedValue([])

    renderPage()

    expect(await screen.findByText('No workouts yet')).toBeInTheDocument()
  })

  it('shows the error message with a retry on failure', async () => {
    const user = userEvent.setup()
    listMock.mockRejectedValueOnce(new ApiError(500, 'server exploded'))

    renderPage()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'server exploded',
    )

    listMock.mockResolvedValue([pushDay])
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByText('Push day')).toBeInTheDocument()
  })

  it('flags an empty name without calling the API', async () => {
    const user = userEvent.setup()
    listMock.mockResolvedValue([])

    renderPage()
    await user.click(await screen.findByRole('button', { name: 'New workout' }))
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Enter a workout name')).toBeInTheDocument()
    expect(createMock).not.toHaveBeenCalled()
  })

  it('creates a workout and appends it without refetching', async () => {
    const user = userEvent.setup()
    listMock.mockResolvedValue([pushDay])
    createMock.mockResolvedValue({
      id: 2,
      user_id: 7,
      name: 'Leg day',
      performed_at: '2026-10-02T00:00:00.000Z',
    })

    renderPage()
    await user.click(await screen.findByRole('button', { name: 'New workout' }))
    await user.type(screen.getByLabelText('Workout name'), '  Leg day  ')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(createMock).toHaveBeenCalledWith(
      { name: 'Leg day' },
      expect.any(String),
    )
    expect(await screen.findByRole('link', { name: 'Leg day' })).toHaveAttribute(
      'href',
      '/workouts/2',
    )
    expect(listMock).toHaveBeenCalledTimes(1)
  })

  it('deletes a workout after inline confirmation', async () => {
    const user = userEvent.setup()
    listMock.mockResolvedValue([pushDay])
    deleteMock.mockResolvedValue(undefined)

    renderPage()
    await user.click(await screen.findByRole('button', { name: 'Delete' }))
    await user.click(screen.getByRole('button', { name: 'Yes, delete' }))

    expect(deleteMock).toHaveBeenCalledWith(1, expect.any(String))
    await waitFor(() =>
      expect(screen.queryByText('Push day')).toBeNull(),
    )
  })

  it('logs out when a mutation fails with 401', async () => {
    const user = userEvent.setup()
    listMock.mockResolvedValue([])
    createMock.mockRejectedValue(new ApiError(401, 'Unauthorized'))

    renderPage()
    await user.click(await screen.findByRole('button', { name: 'New workout' }))
    await user.type(screen.getByLabelText('Workout name'), 'Leg day')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(tokenStorage.read()).toBeNull())
  })
})
