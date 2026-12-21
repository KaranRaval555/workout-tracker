import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { AuthProvider } from '../context/AuthContext'
import { tokenStorage } from '../infra/tokenStorage'
import { futureClaims, makeJwt } from '../test/jwtFactory'
import ExercisesPage from './ExercisesPage'

vi.mock('../api/exercises', () => ({
  listExercises: vi.fn(),
  createExercise: vi.fn(),
  updateExercise: vi.fn(),
  deleteExercise: vi.fn(),
}))

import {
  createExercise,
  deleteExercise,
  listExercises,
  updateExercise,
} from '../api/exercises'

const listMock = vi.mocked(listExercises)
const createMock = vi.mocked(createExercise)
const updateMock = vi.mocked(updateExercise)
const deleteMock = vi.mocked(deleteExercise)

const bench = {
  id: 1,
  user_id: null,
  name: 'Bench Press',
  target_muscle: 'Chest',
  created_at: '2026-10-01T00:00:00.000Z',
}

function renderPage() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <ExercisesPage />
      </AuthProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  listMock.mockReset()
  createMock.mockReset()
  updateMock.mockReset()
  deleteMock.mockReset()
  localStorage.clear()
  tokenStorage.write(makeJwt(futureClaims()))
})

describe('ExercisesPage', () => {
  it('shows a loading state while the list loads', () => {
    listMock.mockReturnValue(new Promise(() => {}))

    renderPage()

    expect(screen.getByRole('status')).toHaveTextContent('Loading')
  })

  it('renders exercises with name and target muscle', async () => {
    listMock.mockResolvedValue([bench])

    renderPage()

    expect(await screen.findByText('Bench Press')).toBeInTheDocument()
    expect(screen.getByText('Chest')).toBeInTheDocument()
  })

  it('shows an empty state when there are no exercises', async () => {
    listMock.mockResolvedValue([])

    renderPage()

    expect(await screen.findByText('No exercises yet')).toBeInTheDocument()
  })

  it('shows the error message with a retry on failure', async () => {
    const user = userEvent.setup()
    listMock.mockRejectedValueOnce(new ApiError(500, 'server exploded'))

    renderPage()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'server exploded',
    )

    listMock.mockResolvedValue([bench])
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByText('Bench Press')).toBeInTheDocument()
  })

  it('flags empty fields without calling the API', async () => {
    const user = userEvent.setup()
    listMock.mockResolvedValue([])

    renderPage()
    await user.click(await screen.findByRole('button', { name: 'New exercise' }))
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Enter an exercise name')).toBeInTheDocument()
    expect(screen.getByText('Enter a target muscle')).toBeInTheDocument()
    expect(createMock).not.toHaveBeenCalled()
  })

  it('creates an exercise with trimmed values and refreshes the list', async () => {
    const user = userEvent.setup()
    listMock.mockResolvedValueOnce([]).mockResolvedValueOnce([
      { ...bench, id: 9, name: 'New Move' },
    ])
    createMock.mockResolvedValue({ message: 'Exercise added' })

    renderPage()
    await user.click(await screen.findByRole('button', { name: 'New exercise' }))
    await user.type(screen.getByLabelText('Name'), '  New Move  ')
    await user.type(screen.getByLabelText('Target muscle'), ' Back ')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(createMock).toHaveBeenCalledWith(
      { name: 'New Move', target_muscle: 'Back' },
      expect.any(String),
    )
    expect(await screen.findByText('New Move')).toBeInTheDocument()
    expect(screen.queryByLabelText('Name')).toBeNull()
  })

  it('edits an exercise in place', async () => {
    const user = userEvent.setup()
    listMock.mockResolvedValue([bench])
    updateMock.mockResolvedValue({
      ...bench,
      name: 'Incline Bench',
    })

    renderPage()
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    const nameInput = screen.getByLabelText('Name')
    await user.clear(nameInput)
    await user.type(nameInput, 'Incline Bench')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(updateMock).toHaveBeenCalledWith(
      1,
      { name: 'Incline Bench', target_muscle: 'Chest' },
      expect.any(String),
    )
    expect(await screen.findByText('Incline Bench')).toBeInTheDocument()
    expect(listMock).toHaveBeenCalledTimes(1)
  })

  it('deletes an exercise after inline confirmation', async () => {
    const user = userEvent.setup()
    listMock.mockResolvedValue([bench])
    deleteMock.mockResolvedValue(undefined)

    renderPage()
    await user.click(await screen.findByRole('button', { name: 'Delete' }))
    await user.click(screen.getByRole('button', { name: 'Yes, delete' }))

    expect(deleteMock).toHaveBeenCalledWith(1, expect.any(String))
    await waitFor(() =>
      expect(screen.queryByText('Bench Press')).toBeNull(),
    )
  })

  it('logs out when a mutation fails with 401', async () => {
    const user = userEvent.setup()
    listMock.mockResolvedValue([])
    createMock.mockRejectedValue(new ApiError(401, 'Unauthorized'))

    renderPage()
    await user.click(await screen.findByRole('button', { name: 'New exercise' }))
    await user.type(screen.getByLabelText('Name'), 'New Move')
    await user.type(screen.getByLabelText('Target muscle'), 'Back')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(tokenStorage.read()).toBeNull())
  })
})
