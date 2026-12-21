import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { AuthProvider } from '../context/AuthContext'
import { tokenStorage } from '../infra/tokenStorage'
import { futureClaims, makeJwt } from '../test/jwtFactory'
import WorkoutsPage from './WorkoutsPage'
import WorkoutDetailPage from './WorkoutDetailPage'

vi.mock('../api/workouts', () => ({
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
vi.mock('../api/exercises', () => ({
  listExercises: vi.fn(),
  getExercise: vi.fn(),
  createExercise: vi.fn(),
  updateExercise: vi.fn(),
  deleteExercise: vi.fn(),
}))

import {
  addExerciseToWorkout,
  addSet,
  deleteSet,
  deleteWorkout,
  getWorkout,
  listWorkoutExercises,
  listWorkoutSets,
  listWorkouts,
  removeExerciseFromWorkout,
  updateSet,
  updateWorkout,
} from '../api/workouts'
import { createExercise, listExercises } from '../api/exercises'

const getWorkoutMock = vi.mocked(getWorkout)
const linkedMock = vi.mocked(listWorkoutExercises)
const setsMock = vi.mocked(listWorkoutSets)
const libraryMock = vi.mocked(listExercises)
const createExerciseMock = vi.mocked(createExercise)
const listWorkoutsMock = vi.mocked(listWorkouts)
const updateWorkoutMock = vi.mocked(updateWorkout)
const deleteWorkoutMock = vi.mocked(deleteWorkout)
const addExerciseMock = vi.mocked(addExerciseToWorkout)
const removeExerciseMock = vi.mocked(removeExerciseFromWorkout)
const addSetMock = vi.mocked(addSet)
const updateSetMock = vi.mocked(updateSet)
const deleteSetMock = vi.mocked(deleteSet)

const pushDay = {
  id: 1,
  user_id: 7,
  name: 'Push day',
  performed_at: '2026-10-01T00:00:00.000Z',
}

const bench = {
  id: 1,
  user_id: null,
  name: 'Bench Press',
  target_muscle: 'Chest',
  created_at: '2026-10-01T00:00:00.000Z',
}

const squat = {
  id: 2,
  user_id: null,
  name: 'Squat',
  target_muscle: 'Quads',
  created_at: '2026-10-01T00:00:00.000Z',
}

const benchSet = {
  id: 10,
  workout_id: 1,
  exercise_id: 1,
  set_number: 1,
  weight: '100.50',
  reps: 8,
  rpe: null,
  created_at: '2026-10-01T00:00:00.000Z',
}

function renderDetail() {
  return render(
    <MemoryRouter initialEntries={['/workouts/1']}>
      <AuthProvider>
        <Routes>
          <Route path="/workouts" element={<WorkoutsPage />} />
          <Route path="/workouts/:id" element={<WorkoutDetailPage />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
  tokenStorage.write(makeJwt(futureClaims()))
  getWorkoutMock.mockResolvedValue(pushDay)
  linkedMock.mockResolvedValue([bench])
  setsMock.mockResolvedValue([])
  libraryMock.mockResolvedValue([bench, squat])
  listWorkoutsMock.mockResolvedValue([])
})

describe('WorkoutDetailPage', () => {
  it('shows a loading state while data loads', () => {
    getWorkoutMock.mockReturnValue(new Promise(() => {}))

    renderDetail()

    expect(screen.getByRole('status')).toHaveTextContent('Loading')
  })

  it('renders the workout, linked exercises, and a back link', async () => {
    renderDetail()

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Push day' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Oct 1, 2026')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /back to workouts/i })).toHaveAttribute(
      'href',
      '/workouts',
    )
    expect(screen.getAllByText('Bench Press').length).toBeGreaterThan(0)
    expect(screen.getByText('No sets yet')).toBeInTheDocument()
  })

  it('shows the error with a back link when the workout is missing', async () => {
    getWorkoutMock.mockRejectedValue(new ApiError(404, 'Workout not found'))

    renderDetail()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Workout not found',
    )
    expect(screen.getByRole('link', { name: /back to workouts/i })).toBeInTheDocument()
  })

  it('logs out when the workout load fails with 401', async () => {
    getWorkoutMock.mockRejectedValue(new ApiError(401, 'Unauthorized'))

    renderDetail()

    await waitFor(() => expect(tokenStorage.read()).toBeNull())
  })

  it('renames the workout', async () => {
    const user = userEvent.setup()
    updateWorkoutMock.mockResolvedValue({ ...pushDay, name: 'Push day 2' })

    renderDetail()
    await user.click(await screen.findByRole('button', { name: 'Rename' }))
    const nameInput = screen.getByLabelText('Workout name')
    await user.clear(nameInput)
    await user.type(nameInput, 'Push day 2')
    const nameForm = nameInput.closest('form')
    expect(nameForm).not.toBeNull()
    await user.click(
      within(nameForm as HTMLElement).getByRole('button', { name: 'Save' }),
    )

    expect(updateWorkoutMock).toHaveBeenCalledWith(
      1,
      { name: 'Push day 2' },
      expect.any(String),
    )
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Push day 2' }),
    ).toBeInTheDocument()
    expect(screen.queryByLabelText('Workout name')).toBeNull()
  })

  it('deletes the workout and lands on the workouts list', async () => {
    const user = userEvent.setup()
    deleteWorkoutMock.mockResolvedValue(undefined)

    renderDetail()
    await user.click(await screen.findByRole('button', { name: 'Delete workout' }))
    await user.click(screen.getByRole('button', { name: 'Yes, delete' }))

    expect(deleteWorkoutMock).toHaveBeenCalledWith(1, expect.any(String))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Workouts' }),
    ).toBeInTheDocument()
  })

  it('adds an exercise that is not linked yet', async () => {
    const user = userEvent.setup()
    linkedMock.mockResolvedValueOnce([bench]).mockResolvedValue([bench, squat])
    addExerciseMock.mockResolvedValue({ message: 'Exercise added to workout' })

    renderDetail()
    await screen.findByRole('heading', { level: 1, name: 'Push day' })

    await user.selectOptions(screen.getByLabelText('Add exercise'), '2')
    await user.click(screen.getByRole('button', { name: 'Add' }))

    expect(addExerciseMock).toHaveBeenCalledWith(1, 2, expect.any(String))
    await waitFor(() => expect(linkedMock).toHaveBeenCalledTimes(2))
    expect(screen.getAllByRole('button', { name: 'Remove' })).toHaveLength(2)
  })

  it('removes a linked exercise after confirmation', async () => {
    const user = userEvent.setup()
    removeExerciseMock.mockResolvedValue(undefined)

    renderDetail()
    await screen.findByRole('heading', { level: 1, name: 'Push day' })

    await user.click(screen.getByRole('button', { name: 'Remove' }))
    await user.click(screen.getByRole('button', { name: 'Yes, remove' }))

    expect(removeExerciseMock).toHaveBeenCalledWith(1, 1, expect.any(String))
    expect(
      await screen.findByText('No exercises in this workout yet'),
    ).toBeInTheDocument()
  })

  it('adds the first set with a derived set number', async () => {
    const user = userEvent.setup()
    addSetMock.mockResolvedValue({
      ...benchSet,
      id: 11,
      weight: '100.50',
    })

    renderDetail()
    await screen.findByRole('heading', { level: 1, name: 'Push day' })

    await user.selectOptions(screen.getByLabelText('Exercise'), '1')
    await user.type(screen.getByLabelText('Weight'), '100.5')
    await user.type(screen.getByLabelText('Reps'), '8')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(addSetMock).toHaveBeenCalledWith(
      1,
      { exercise_id: 1, set_number: 1, weight: 100.5, reps: 8 },
      expect.any(String),
    )
    expect(await screen.findByText('100.5')).toBeInTheDocument()
    expect(screen.queryByText('No sets yet')).toBeNull()
  })

  it('flags a missing exercise, weight, and reps together', async () => {
    const user = userEvent.setup()

    renderDetail()
    await screen.findByRole('heading', { level: 1, name: 'Push day' })

    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(
      await screen.findByText('Choose an exercise', {
        selector: '[role="alert"]',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Enter a valid weight', { selector: '[role="alert"]' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Enter a positive number of reps', {
        selector: '[role="alert"]',
      }),
    ).toBeInTheDocument()
    expect(addSetMock).not.toHaveBeenCalled()
  })

  it('updates weight and reps of an existing set', async () => {
    const user = userEvent.setup()
    setsMock.mockResolvedValue([benchSet])
    updateSetMock.mockResolvedValue({ ...benchSet, reps: 6 })

    renderDetail()
    await screen.findByRole('heading', { level: 1, name: 'Push day' })

    await user.click(screen.getByRole('button', { name: 'Edit' }))
    const repsInput = screen.getByLabelText('Reps')
    await user.clear(repsInput)
    await user.type(repsInput, '6')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(updateSetMock).toHaveBeenCalledWith(
      10,
      { weight: 100.5, reps: 6 },
      expect.any(String),
    )
    expect(await screen.findByRole('cell', { name: '6' })).toBeInTheDocument()
    expect(setsMock).toHaveBeenCalledTimes(1)
  })

  it('deletes a set after confirmation', async () => {
    const user = userEvent.setup()
    setsMock.mockResolvedValue([benchSet])
    deleteSetMock.mockResolvedValue(undefined)

    renderDetail()
    await screen.findByRole('heading', { level: 1, name: 'Push day' })

    const table = screen.getByRole('table')
    await user.click(within(table).getByRole('button', { name: 'Delete' }))
    await user.click(within(table).getByRole('button', { name: 'Yes, delete' }))

    expect(deleteSetMock).toHaveBeenCalledWith(10, expect.any(String))
    expect(await screen.findByText('No sets yet')).toBeInTheDocument()
  })

  it('derives the set exercise name from the library with a fallback', async () => {
    setsMock.mockResolvedValue([
      benchSet,
      { ...benchSet, id: 11, set_number: 2, exercise_id: 99 },
    ])

    renderDetail()

    expect(
      await screen.findByRole('cell', { name: 'Bench Press' }),
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('cell', { name: 'Exercise #99' }),
    ).toBeInTheDocument()
  })

  it('shows the inline create form when the library is empty', async () => {
    libraryMock.mockResolvedValue([])

    renderDetail()

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Push day' }),
    ).toBeInTheDocument()
    expect(await screen.findByLabelText('Name')).toBeInTheDocument()
    expect(screen.getByLabelText('Target muscle')).toBeInTheDocument()
    expect(
      screen.queryByText('No exercises in your library yet.'),
    ).toBeNull()
    expect(screen.queryByLabelText('Add exercise')).toBeNull()
  })

  it('creates an exercise and links it to this workout from the inline form', async () => {
    const user = userEvent.setup()
    const fresh = {
      id: 42,
      user_id: null,
      name: 'Row',
      target_muscle: 'Back',
      created_at: '2026-10-04T00:00:00.000Z',
    }
    libraryMock.mockResolvedValueOnce([]).mockResolvedValue([fresh])
    linkedMock.mockResolvedValueOnce([]).mockResolvedValue([fresh])
    createExerciseMock.mockResolvedValue({ message: 'Exercise added' })
    addExerciseMock.mockResolvedValue({
      message: 'Exercise added to workout',
    })

    renderDetail()
    await screen.findByRole('heading', { level: 1, name: 'Push day' })

    await user.type(await screen.findByLabelText('Name'), 'Row')
    await user.type(screen.getByLabelText('Target muscle'), 'Back')
    const nameInput = screen.getByLabelText('Name')
    const form = nameInput.closest('form')
    expect(form).not.toBeNull()
    await user.click(within(form as HTMLElement).getByRole('button', { name: 'Save' }))

    expect(createExerciseMock).toHaveBeenCalledWith(
      { name: 'Row', target_muscle: 'Back' },
      expect.any(String),
    )
    expect(addExerciseMock).toHaveBeenCalledWith(1, 42, expect.any(String))
    expect(
      await screen.findByText('Row', { selector: 'li p' }),
    ).toBeInTheDocument()
    expect(screen.queryByLabelText('Name')).toBeNull()
  })

  it('reveals and hides the inline form with New exercise and Cancel', async () => {
    const user = userEvent.setup()

    renderDetail()
    await screen.findByRole('heading', { level: 1, name: 'Push day' })

    expect(await screen.findByLabelText('Add exercise')).toBeInTheDocument()
    expect(screen.queryByLabelText('Target muscle')).toBeNull()

    await user.click(screen.getByRole('button', { name: 'New exercise' }))
    expect(screen.getByLabelText('Target muscle')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByLabelText('Target muscle')).toBeNull()
    expect(screen.getByLabelText('Add exercise')).toBeInTheDocument()
  })

  it('validates the inline exercise form before calling the API', async () => {
    const user = userEvent.setup()

    renderDetail()
    await screen.findByRole('heading', { level: 1, name: 'Push day' })

    await user.click(await screen.findByRole('button', { name: 'New exercise' }))
    const muscleInput = screen.getByLabelText('Target muscle')
    const form = muscleInput.closest('form')
    expect(form).not.toBeNull()
    await user.click(within(form as HTMLElement).getByRole('button', { name: 'Save' }))

    expect(
      await screen.findByText('Enter an exercise name', {
        selector: '[role="alert"]',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Enter a target muscle', {
        selector: '[role="alert"]',
      }),
    ).toBeInTheDocument()
    expect(createExerciseMock).not.toHaveBeenCalled()
  })

  it('keeps the inline form open and shows an alert when creation fails', async () => {
    const user = userEvent.setup()
    createExerciseMock.mockRejectedValue(new ApiError(500, 'Library exploded'))

    renderDetail()
    await screen.findByRole('heading', { level: 1, name: 'Push day' })

    await user.click(await screen.findByRole('button', { name: 'New exercise' }))
    await user.type(screen.getByLabelText('Name'), 'Row')
    await user.type(screen.getByLabelText('Target muscle'), 'Back')
    const form = screen.getByLabelText('Name').closest('form')
    expect(form).not.toBeNull()
    await user.click(within(form as HTMLElement).getByRole('button', { name: 'Save' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Library exploded',
    )
    expect(screen.getByLabelText('Target muscle')).toBeInTheDocument()
    expect(addExerciseMock).not.toHaveBeenCalled()
  })
})
