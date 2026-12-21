import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { createExercise, listExercises } from '../api/exercises'
import type { Exercise } from '../api/types'
import {
  addExerciseToWorkout,
  addSet,
  deleteSet,
  deleteWorkout,
  getWorkout,
  listWorkoutExercises,
  listWorkoutSets,
  removeExerciseFromWorkout,
  updateSet,
  updateWorkout,
} from '../api/workouts'
import { Alert } from '../components/Alert'
import { buttonClasses, Button } from '../components/Button'
import { ConfirmButton } from '../components/ConfirmButton'
import { ExerciseForm } from '../components/ExerciseForm'
import { PencilIcon, PlusIcon, SpinnerIcon } from '../components/icons'
import { SetForm } from '../components/SetForm'
import { SetTable, type SetTableRow } from '../components/SetTable'
import { WorkoutForm } from '../components/WorkoutForm'
import { useAuth } from '../context/AuthContext'
import { useResource } from '../hooks/useResource'
import { describeApiError, isSessionExpired } from '../utils/errors'
import { formatPerformedDate, formatWeight } from '../utils/format'
import { append, removeById, replaceById } from '../utils/loadState'
import {
  parseSetForm,
  validateExerciseForm,
  validateWorkoutForm,
  type ExerciseFormErrors,
  type SetFormErrors,
  type SetFormValues,
  type WorkoutFormErrors,
} from '../utils/validators'

function findCreated(
  rows: readonly Exercise[],
  name: string,
): Exercise | undefined {
  let best: Exercise | undefined
  for (const row of rows) {
    if (row.name === name && (best === undefined || row.id > best.id)) {
      best = row
    }
  }
  return best
}

export default function WorkoutDetailPage() {
  const { id } = useParams()
  const workoutId = Number(id)
  const { token, logout } = useAuth()
  const workout = useResource((t) => getWorkout(workoutId, t))
  const linked = useResource((t) => listWorkoutExercises(workoutId, t))
  const sets = useResource((t) => listWorkoutSets(workoutId, t))
  const library = useResource(listExercises)
  const workoutState = workout.state
  const linkedState = linked.state
  const setsState = sets.state
  const libraryState = library.state

  const [deleted, setDeleted] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState<
    null | 'rename' | 'set' | 'add' | 'exercise'
  >(null)
  const [showRename, setShowRename] = useState(false)
  const [renameErrors, setRenameErrors] = useState<WorkoutFormErrors>({})
  const [editingSetId, setEditingSetId] = useState<number | null>(null)
  const [setErrors, setSetErrors] = useState<SetFormErrors>({})
  const [selectedExercise, setSelectedExercise] = useState<number | null>(null)
  const [exerciseFormOpen, setExerciseFormOpen] = useState<boolean | null>(null)
  const [exerciseErrors, setExerciseErrors] = useState<ExerciseFormErrors>({})

  if (deleted) {
    return <Navigate to="/workouts" replace />
  }
  if (!token) {
    return null
  }
  const authToken = token

  function handleError(error: unknown): void {
    if (isSessionExpired(error)) {
      logout()
      return
    }
    setActionError(describeApiError(error))
  }

  async function handleRename(name: string) {
    const errors = validateWorkoutForm({ name })
    setRenameErrors(errors)
    setActionError(null)
    if (Object.keys(errors).length > 0) {
      return
    }

    setSubmitting('rename')
    try {
      const updated = await updateWorkout(workoutId, { name }, authToken)
      workout.mutate(() => updated)
      setShowRename(false)
    } catch (error) {
      handleError(error)
    } finally {
      setSubmitting(null)
    }
  }

  async function handleDeleteWorkout() {
    try {
      await deleteWorkout(workoutId, authToken)
      setDeleted(true)
    } catch (error) {
      handleError(error)
    }
  }

  async function handleAddExercise() {
    if (selectedExercise === null) {
      return
    }

    setSubmitting('add')
    setActionError(null)
    try {
      await addExerciseToWorkout(workoutId, selectedExercise, authToken)
      setSelectedExercise(null)
      linked.reload()
    } catch (error) {
      handleError(error)
    } finally {
      setSubmitting(null)
    }
  }

  async function handleRemoveExercise(exerciseId: number) {
    try {
      await removeExerciseFromWorkout(workoutId, exerciseId, authToken)
      linked.mutate((rows) => removeById(rows, exerciseId))
    } catch (error) {
      handleError(error)
    }
  }

  async function handleCreateAndLink(values: {
    readonly name: string
    readonly targetMuscle: string
  }) {
    const errors = validateExerciseForm({
      name: values.name,
      target_muscle: values.targetMuscle,
    })
    setExerciseErrors(errors)
    setActionError(null)
    if (Object.keys(errors).length > 0) {
      return
    }

    const input = { name: values.name, target_muscle: values.targetMuscle }
    setSubmitting('exercise')
    try {
      await createExercise(input, authToken)
      const refreshed = await listExercises(authToken)
      library.mutate(() => refreshed)
      const created = findCreated(refreshed, input.name)
      if (created === undefined) {
        setActionError(
          'Exercise was created, but could not be linked — add it from the picker.',
        )
        return
      }
      await addExerciseToWorkout(workoutId, created.id, authToken)
      linked.reload()
      setExerciseFormOpen(false)
      setExerciseErrors({})
    } catch (error) {
      handleError(error)
    } finally {
      setSubmitting(null)
    }
  }

  async function handleSetSubmit(values: SetFormValues) {
    const result = parseSetForm(values)
    if (!result.ok) {
      setSetErrors(result.errors)
      return
    }
    setSetErrors({})
    setActionError(null)

    setSubmitting('set')
    try {
      if (editingSetId !== null) {
        const updated = await updateSet(
          editingSetId,
          { weight: result.value.weight, reps: result.value.reps },
          authToken,
        )
        sets.mutate((rows) => replaceById(rows, updated))
        setEditingSetId(null)
      } else {
        const created = await addSet(
          workoutId,
          { ...result.value, set_number: nextSetNumber },
          authToken,
        )
        sets.mutate((rows) => append(rows, created))
      }
    } catch (error) {
      handleError(error)
    } finally {
      setSubmitting(null)
    }
  }

  async function handleDeleteSet(setId: number) {
    try {
      await deleteSet(setId, authToken)
      sets.mutate((rows) => removeById(rows, setId))
    } catch (error) {
      handleError(error)
    }
  }

  const linkedIds = new Set(
    linkedState.status === 'ready' ? linkedState.data.map((exercise) => exercise.id) : [],
  )
  const available =
    libraryState.status === 'ready'
      ? libraryState.data.filter((exercise) => !linkedIds.has(exercise.id))
      : []
  const showExerciseForm =
    exerciseFormOpen ??
    (libraryState.status === 'ready' && libraryState.data.length === 0)
  const linkedExercises =
    linkedState.status === 'ready' ? linkedState.data : []
  const setRows: SetTableRow[] =
    setsState.status === 'ready'
      ? setsState.data.map((set) => ({
          set,
          exerciseName: nameOf(set.exercise_id),
        }))
      : []
  const nextSetNumber =
    setsState.status === 'ready'
      ? Math.max(0, ...setsState.data.map((set) => set.set_number)) + 1
      : 1
  const editingSet =
    editingSetId !== null && setsState.status === 'ready'
      ? setsState.data.find((set) => set.id === editingSetId)
      : undefined
  const sectionError =
    linkedState.status === 'error'
      ? linkedState.error
      : setsState.status === 'error'
        ? setsState.error
        : libraryState.status === 'error'
          ? libraryState.error
          : null

  function nameOf(exerciseId: number): string {
    const fromLibrary =
      libraryState.status === 'ready'
        ? libraryState.data.find((exercise) => exercise.id === exerciseId)?.name
        : undefined
    const fromLinked =
      linkedState.status === 'ready'
        ? linkedState.data.find((exercise) => exercise.id === exerciseId)?.name
        : undefined
    return fromLibrary ?? fromLinked ?? `Exercise #${exerciseId}`
  }

  return (
    <div className="space-y-6">
      {workoutState.status === 'loading' ? (
        <div
          role="status"
          className="flex items-center gap-2 text-sm text-slate-500"
        >
          <SpinnerIcon className="h-5 w-5" />
          Loading…
        </div>
      ) : null}

      {workoutState.status === 'error' ? (
        <div className="space-y-3">
          <Alert>{describeApiError(workoutState.error)}</Alert>
          <Link
            to="/workouts"
            className={buttonClasses('secondary', 'md')}
          >
            Back to workouts
          </Link>
        </div>
      ) : null}

      {workoutState.status === 'ready' ? (
        <>
          {actionError ? <Alert>{actionError}</Alert> : null}
          {sectionError ? <Alert>{describeApiError(sectionError)}</Alert> : null}

          <div className="flex items-start justify-between gap-4">
            <div>
              <Link
                to="/workouts"
                className="rounded text-sm font-medium text-dow transition hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dow"
              >
                ← Back to workouts
              </Link>
              <h1 className="mt-1 font-display text-2xl font-bold text-navy">
                {workoutState.data.name}
              </h1>
              <p className="text-sm text-slate-500">
                {formatPerformedDate(workoutState.data.performed_at)}
              </p>
            </div>
            {!showRename ? (
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowRename(true)
                    setRenameErrors({})
                    setActionError(null)
                  }}
                >
                  <PencilIcon className="h-4 w-4" />
                  Rename
                </Button>
                <ConfirmButton
                  label="Delete workout"
                  onConfirm={handleDeleteWorkout}
                />
              </div>
            ) : null}
          </div>

          {showRename ? (
            <div className="rounded-lg border border-steel-200 bg-white p-5 shadow-sm">
              <WorkoutForm
                initialValues={{ name: workoutState.data.name }}
                fieldErrors={renameErrors}
                submitting={submitting === 'rename'}
                onSubmit={handleRename}
                onCancel={() => {
                  setShowRename(false)
                  setRenameErrors({})
                }}
              />
            </div>
          ) : null}

          <section className="space-y-4">
            <h2 className="font-display text-lg font-bold text-navy">Exercises</h2>

            {libraryState.status === 'ready' && linkedState.status === 'ready' ? (
              <div className="space-y-4">
                {available.length > 0 ? (
                  <div className="flex flex-wrap items-end gap-3 rounded-lg border border-steel-200 bg-white p-4 shadow-sm">
                    <div className="min-w-56">
                      <label
                        htmlFor="add-exercise"
                        className="mb-1.5 block text-sm font-medium text-slate-700"
                      >
                        Add exercise
                      </label>
                      <select
                        id="add-exercise"
                        value={selectedExercise ?? ''}
                        onChange={(event) =>
                          setSelectedExercise(
                            event.target.value === ''
                              ? null
                              : Number(event.target.value),
                          )
                        }
                        className="h-11 w-full rounded-lg border border-steel-300 bg-white px-3.5 text-sm text-slate-900 shadow-sm transition focus:border-dow focus:outline-none focus:ring-4 focus:ring-dow/15"
                      >
                        <option value="" disabled>
                          Choose an exercise
                        </option>
                        {available.map((exercise) => (
                          <option key={exercise.id} value={exercise.id}>
                            {exercise.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <Button
                      size="lg"
                      disabled={
                        selectedExercise === null || submitting === 'add'
                      }
                      onClick={handleAddExercise}
                    >
                      {submitting === 'add' ? 'Adding…' : 'Add'}
                    </Button>
                  </div>
                ) : libraryState.data.length > 0 ? (
                  <p className="text-sm text-slate-500">
                    All exercises are already added.
                  </p>
                ) : null}

                {libraryState.data.length === 0 && !showExerciseForm ? (
                  <p className="text-sm text-slate-500">
                    No exercises in your library yet.
                  </p>
                ) : null}

                {!showExerciseForm ? (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setExerciseFormOpen(true)
                      setExerciseErrors({})
                      setActionError(null)
                    }}
                  >
                    <PlusIcon className="h-4 w-4" />
                    New exercise
                  </Button>
                ) : null}

                {showExerciseForm ? (
                  <div className="rounded-lg border border-steel-200 bg-white p-5 shadow-sm">
                    <ExerciseForm
                      fieldErrors={exerciseErrors}
                      submitting={submitting === 'exercise'}
                      onSubmit={handleCreateAndLink}
                      onCancel={() => {
                        setExerciseFormOpen(false)
                        setExerciseErrors({})
                      }}
                    />
                  </div>
                ) : null}
              </div>
            ) : null}

            {linkedState.status === 'ready' ? (
              linkedExercises.length > 0 ? (
                <ul className="divide-y divide-steel-200 rounded-lg border border-steel-200 bg-white shadow-sm">
                  {linkedExercises.map((exercise) => (
                    <li
                      key={exercise.id}
                      className="flex items-center justify-between gap-4 px-5 py-4"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          {exercise.name}
                        </p>
                        <p className="text-sm text-slate-500">
                          {exercise.target_muscle ?? '—'}
                        </p>
                      </div>
                      <ConfirmButton
                        label="Remove"
                        confirmLabel="Yes, remove"
                        onConfirm={() => handleRemoveExercise(exercise.id)}
                      />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-lg border border-dashed border-steel-300 bg-white p-6 text-center text-sm text-steel-500">
                  No exercises in this workout yet
                </p>
              )
            ) : null}
          </section>

          <section className="space-y-4">
            <h2 className="font-display text-lg font-bold text-navy">Sets</h2>

            {setsState.status === 'ready' ? (
              <>
                {setRows.length > 0 ? (
                  <div className="overflow-hidden rounded-lg border border-steel-200 bg-white shadow-sm">
                    <SetTable
                      rows={setRows}
                      onEdit={(set) => {
                        setEditingSetId(set.id)
                        setSetErrors({})
                      }}
                      onDelete={(set) => handleDeleteSet(set.id)}
                    />
                  </div>
                ) : (
                  <p className="rounded-lg border border-dashed border-steel-300 bg-white p-6 text-center text-sm text-steel-500">
                    No sets yet
                  </p>
                )}

                {linkedState.status === 'ready' ? (
                  linkedExercises.length > 0 ? (
                    <div className="rounded-lg border border-steel-200 bg-white p-5 shadow-sm">
                      <SetForm
                        key={editingSetId ?? `create-${setRows.length}`}
                        exercises={linkedExercises}
                        initialValues={
                          editingSet
                            ? {
                                exerciseId: editingSet.exercise_id,
                                weight: formatWeight(editingSet.weight),
                                reps: String(editingSet.reps),
                              }
                            : undefined
                        }
                        setNumber={editingSet?.set_number ?? nextSetNumber}
                        fieldErrors={setErrors}
                        submitting={submitting === 'set'}
                        onSubmit={handleSetSubmit}
                        onCancel={
                          editingSetId !== null
                            ? () => {
                                setEditingSetId(null)
                                setSetErrors({})
                              }
                            : undefined
                        }
                      />
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500">
                      Link an exercise first to record sets.
                    </p>
                  )
                ) : null}
              </>
            ) : null}
          </section>
        </>
      ) : null}
    </div>
  )
}
