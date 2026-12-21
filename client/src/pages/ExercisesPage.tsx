import { useState } from 'react'
import {
  createExercise,
  deleteExercise,
  listExercises,
  updateExercise,
} from '../api/exercises'
import type { Exercise } from '../api/types'
import { Alert } from '../components/Alert'
import { Button } from '../components/Button'
import { ConfirmButton } from '../components/ConfirmButton'
import { ExerciseForm } from '../components/ExerciseForm'
import { PencilIcon, PlusIcon, SpinnerIcon } from '../components/icons'
import { useAuth } from '../context/AuthContext'
import { useResource } from '../hooks/useResource'
import { describeApiError, isSessionExpired } from '../utils/errors'
import {
  removeById,
  replaceById,
} from '../utils/loadState'
import {
  validateExerciseForm,
  type ExerciseFormErrors,
} from '../utils/validators'

export default function ExercisesPage() {
  const { token, logout } = useAuth()
  const { state, reload, mutate } = useResource(listExercises)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [fieldErrors, setFieldErrors] = useState<ExerciseFormErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (!token) {
    return null
  }
  const authToken = token

  function openCreate() {
    setEditingId(null)
    setShowForm(true)
    setFieldErrors({})
    setFormError(null)
  }

  function openEdit(exercise: Exercise) {
    setEditingId(exercise.id)
    setShowForm(true)
    setFieldErrors({})
    setFormError(null)
  }

  function closeForm() {
    setShowForm(false)
    setEditingId(null)
    setFieldErrors({})
    setFormError(null)
  }

  async function submitForm(values: {
    readonly name: string
    readonly targetMuscle: string
  }) {
    const errors = validateExerciseForm({
      name: values.name,
      target_muscle: values.targetMuscle,
    })
    setFieldErrors(errors)
    setFormError(null)
    if (Object.keys(errors).length > 0) {
      return
    }

    const input = { name: values.name, target_muscle: values.targetMuscle }
    setSubmitting(true)
    try {
      if (editingId !== null) {
        const updated = await updateExercise(editingId, input, authToken)
        mutate((rows) => replaceById(rows, updated))
        closeForm()
      } else {
        await createExercise(input, authToken)
        closeForm()
        reload()
      }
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
      await deleteExercise(id, authToken)
      mutate((rows) => removeById(rows, id))
    } catch (error) {
      if (isSessionExpired(error)) {
        logout()
        return
      }
      setFormError(describeApiError(error))
    }
  }

  const editing =
    state.status === 'ready' && editingId !== null
      ? state.data.find((exercise) => exercise.id === editingId)
      : undefined

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-navy">Exercises</h1>
        {state.status === 'ready' && !showForm ? (
          <Button onClick={openCreate}>
            <PlusIcon className="h-4 w-4" />
            New exercise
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
              <ExerciseForm
                key={editingId ?? 'new'}
                initialValues={
                  editing
                    ? {
                        name: editing.name,
                        targetMuscle: editing.target_muscle ?? '',
                      }
                    : undefined
                }
                fieldErrors={fieldErrors}
                submitting={submitting}
                onSubmit={submitForm}
                onCancel={closeForm}
              />
            </div>
          ) : null}

          {state.data.length === 0 && !showForm ? (
            <div className="rounded-lg border border-dashed border-steel-300 bg-white p-10 text-center">
              <p className="font-semibold text-navy">No exercises yet</p>
              <p className="mt-1 text-sm text-steel-500">
                Create your first exercise to build your library.
              </p>
            </div>
          ) : null}

          {state.data.length > 0 ? (
            <ul className="divide-y divide-steel-200 rounded-lg border border-steel-200 bg-white shadow-sm">
              {state.data.map((exercise) => (
                <li
                  key={exercise.id}
                  className="flex items-center justify-between gap-4 px-5 py-4"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {exercise.name}
                    </p>
                    <p className="text-sm text-steel-500">
                      {exercise.target_muscle ?? '—'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(exercise)}>
                      <PencilIcon className="h-4 w-4" />
                      Edit
                    </Button>
                    <ConfirmButton
                      label="Delete"
                      onConfirm={() => handleDelete(exercise.id)}
                    />
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : null}
    </div>
  )
}
