import { useState, type FormEvent } from 'react'
import type { Exercise } from '../api/types'
import type { SetFormErrors, SetFormValues } from '../utils/validators'
import { Button } from './Button'
import { FormField } from './FormField'

interface SetFormProps {
  readonly exercises: readonly Exercise[]
  readonly initialValues?: {
    readonly exerciseId: number
    readonly weight: string
    readonly reps: string
  }
  readonly setNumber: number
  readonly fieldErrors: SetFormErrors
  readonly submitting: boolean
  readonly onSubmit: (values: SetFormValues) => void
  readonly onCancel?: (() => void) | undefined
}

export function SetForm({
  exercises,
  initialValues,
  setNumber,
  fieldErrors,
  submitting,
  onSubmit,
  onCancel,
}: SetFormProps) {
  const [exerciseId, setExerciseId] = useState<number | null>(
    initialValues?.exerciseId ?? null,
  )
  const [weight, setWeight] = useState(initialValues?.weight ?? '')
  const [reps, setReps] = useState(initialValues?.reps ?? '')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit({ exerciseId, weight: weight.trim(), reps: reps.trim() })
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <p className="text-sm font-semibold text-slate-700">Set {setNumber}</p>

      <div>
      <label
        htmlFor="set-exercise"
        className="mb-1.5 block text-sm font-medium text-navy"
      >
          Exercise
        </label>
        <select
          id="set-exercise"
          value={exerciseId ?? ''}
          onChange={(event) =>
            setExerciseId(
              event.target.value === '' ? null : Number(event.target.value),
            )
          }
          aria-invalid={fieldErrors.exercise ? true : undefined}
          className="h-11 w-full rounded-lg border border-steel-300 bg-white px-3.5 text-sm text-slate-900 shadow-sm transition focus:border-dow focus:outline-none focus:ring-4 focus:ring-dow/15"
        >
          <option value="" disabled>
            Choose an exercise
          </option>
          {exercises.map((exercise) => (
            <option key={exercise.id} value={exercise.id}>
              {exercise.name}
            </option>
          ))}
        </select>
        {fieldErrors.exercise ? (
          <p role="alert" className="mt-1.5 text-sm text-red-600">
            {fieldErrors.exercise}
          </p>
        ) : null}
      </div>

      <FormField
        id="set-weight"
        label="Weight"
        value={weight}
        onChange={setWeight}
        error={fieldErrors.weight}
        placeholder="100"
      />
      <FormField
        id="set-reps"
        label="Reps"
        value={reps}
        onChange={setReps}
        error={fieldErrors.reps}
        placeholder="8"
      />

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Saving…' : 'Save'}
        </Button>
        {onCancel ? (
          <Button variant="ghost" disabled={submitting} onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  )
}
