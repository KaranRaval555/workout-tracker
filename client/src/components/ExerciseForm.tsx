import { useState, type FormEvent } from 'react'
import type { ExerciseFormErrors } from '../utils/validators'
import { Button } from './Button'
import { FormField } from './FormField'

interface ExerciseFormProps {
  readonly initialValues?: {
    readonly name: string
    readonly targetMuscle: string
  }
  readonly fieldErrors: ExerciseFormErrors
  readonly submitting: boolean
  readonly onSubmit: (values: {
    readonly name: string
    readonly targetMuscle: string
  }) => void
  readonly onCancel: () => void
}

export function ExerciseForm({
  initialValues,
  fieldErrors,
  submitting,
  onSubmit,
  onCancel,
}: ExerciseFormProps) {
  const [name, setName] = useState(initialValues?.name ?? '')
  const [targetMuscle, setTargetMuscle] = useState(
    initialValues?.targetMuscle ?? '',
  )

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit({ name: name.trim(), targetMuscle: targetMuscle.trim() })
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <FormField
        id="exercise-name"
        label="Name"
        value={name}
        onChange={setName}
        error={fieldErrors.name}
        placeholder="Bench Press"
      />
      <FormField
        id="exercise-muscle"
        label="Target muscle"
        value={targetMuscle}
        onChange={setTargetMuscle}
        error={fieldErrors.target_muscle}
        placeholder="Chest"
      />
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Saving…' : 'Save'}
        </Button>
        <Button variant="ghost" disabled={submitting} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
