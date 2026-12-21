import { useState, type FormEvent } from 'react'
import type { WorkoutFormErrors } from '../utils/validators'
import { Button } from './Button'
import { FormField } from './FormField'

interface WorkoutFormProps {
  readonly initialValues?: { readonly name: string }
  readonly fieldErrors: WorkoutFormErrors
  readonly submitting: boolean
  readonly onSubmit: (name: string) => void
  readonly onCancel: () => void
}

export function WorkoutForm({
  initialValues,
  fieldErrors,
  submitting,
  onSubmit,
  onCancel,
}: WorkoutFormProps) {
  const [name, setName] = useState(initialValues?.name ?? '')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit(name.trim())
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <FormField
        id="workout-name"
        label="Workout name"
        value={name}
        onChange={setName}
        error={fieldErrors.name}
        placeholder="Push day"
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
