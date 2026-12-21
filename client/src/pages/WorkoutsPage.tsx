import { useState } from 'react'
import { Link } from 'react-router-dom'
import { createWorkout, deleteWorkout, listWorkouts } from '../api/workouts'
import { Alert } from '../components/Alert'
import { Button } from '../components/Button'
import { ConfirmButton } from '../components/ConfirmButton'
import { PlusIcon, SpinnerIcon } from '../components/icons'
import { WorkoutForm } from '../components/WorkoutForm'
import { useAuth } from '../context/AuthContext'
import { useResource } from '../hooks/useResource'
import { describeApiError, isSessionExpired } from '../utils/errors'
import { formatPerformedDate } from '../utils/format'
import { append, removeById } from '../utils/loadState'
import { validateWorkoutForm, type WorkoutFormErrors } from '../utils/validators'

export default function WorkoutsPage() {
  const { token, logout } = useAuth()
  const { state, reload, mutate } = useResource(listWorkouts)
  const [showForm, setShowForm] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<WorkoutFormErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (!token) {
    return null
  }
  const authToken = token

  function openCreate() {
    setShowForm(true)
    setFieldErrors({})
    setFormError(null)
  }

  function closeForm() {
    setShowForm(false)
    setFieldErrors({})
    setFormError(null)
  }

  async function handleCreate(name: string) {
    const errors = validateWorkoutForm({ name })
    setFieldErrors(errors)
    setFormError(null)
    if (Object.keys(errors).length > 0) {
      return
    }

    setSubmitting(true)
    try {
      const created = await createWorkout({ name }, authToken)
      mutate((rows) => append(rows, created))
      closeForm()
    } catch (error) {
      if (isSessionExpired(error)) {
        logout()
        return
      }
      setFormError(describeApiError(error))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(id: number) {
    try {
      await deleteWorkout(id, authToken)
      mutate((rows) => removeById(rows, id))
    } catch (error) {
      if (isSessionExpired(error)) {
        logout()
        return
      }
      setFormError(describeApiError(error))
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-navy">Workouts</h1>
        {state.status === 'ready' && !showForm ? (
          <Button onClick={openCreate}>
            <PlusIcon className="h-4 w-4" />
            New workout
          </Button>
        ) : null}
      </div>

      {state.status === 'loading' ? (
        <div
          role="status"
          className="flex items-center gap-2 text-sm text-steel-500"
        >
          <SpinnerIcon className="h-5 w-5" />
          Loading…
        </div>
      ) : null}

      {state.status === 'error' ? (
        <div className="space-y-3">
          <Alert>{describeApiError(state.error)}</Alert>
          <Button variant="secondary" onClick={reload}>
            Try again
          </Button>
        </div>
      ) : null}

      {state.status === 'ready' ? (
        <>
          {formError ? <Alert>{formError}</Alert> : null}

          {showForm ? (
            <div className="rounded-lg border border-steel-200 bg-white p-5 shadow-sm">
              <WorkoutForm
                fieldErrors={fieldErrors}
                submitting={submitting}
                onSubmit={handleCreate}
                onCancel={closeForm}
              />
            </div>
          ) : null}

          {state.data.length === 0 && !showForm ? (
            <div className="rounded-lg border border-dashed border-steel-300 bg-white p-10 text-center">
              <p className="font-semibold text-navy">No workouts yet</p>
              <p className="mt-1 text-sm text-steel-500">
                Create your first workout to start tracking your training.
              </p>
            </div>
          ) : null}

          {state.data.length > 0 ? (
            <ul className="divide-y divide-steel-200 rounded-lg border border-steel-200 bg-white shadow-sm">
              {state.data.map((workout) => (
                <li
                  key={workout.id}
                  className="flex items-center justify-between gap-4 px-5 py-4"
                >
                  <div>
                    <Link
                      to={`/workouts/${workout.id}`}
                      className="rounded font-semibold text-dow transition hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dow"
                    >
                      {workout.name}
                    </Link>
                    <p className="text-sm text-steel-500">
                      {formatPerformedDate(workout.performed_at)}
                    </p>
                  </div>
                  <ConfirmButton
                    label="Delete"
                    onConfirm={() => handleDelete(workout.id)}
                  />
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : null}
    </div>
  )
}
