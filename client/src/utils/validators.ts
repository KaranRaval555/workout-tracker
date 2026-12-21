import { parseRepsInput, parseWeightInput } from './format'

export interface PasswordCheck {
  id: string
  label: string
  passed: boolean
}

export interface SignupFields {
  username: string
  email: string
  password: string
  confirm: string
}

export type SignupErrors = Partial<Record<keyof SignupFields, string>>

export interface LoginFields {
  key: string
  password: string
}

export type LoginErrors = Partial<Record<keyof LoginFields, string>>

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Mirrors the server CreateUserDto (class-validator IsStrongPassword).
export function passwordChecks(value: string): PasswordCheck[] {
  return [
    { id: 'length', label: 'At least 10 characters', passed: value.length >= 10 },
    { id: 'upper', label: 'An uppercase letter', passed: /[A-Z]/.test(value) },
    { id: 'lower', label: 'A lowercase letter', passed: /[a-z]/.test(value) },
    { id: 'number', label: 'A number', passed: /\d/.test(value) },
    { id: 'symbol', label: 'A symbol', passed: /[^A-Za-z0-9]/.test(value) },
  ]
}

export function isStrongPassword(value: string): boolean {
  return passwordChecks(value).every((check) => check.passed)
}

export function validateSignup(
  fields: Readonly<SignupFields>,
): SignupErrors {
  const errors: SignupErrors = {}

  if (fields.username.trim().length < 5) {
    errors.username = 'Username must be at least 5 characters'
  }
  if (!EMAIL_PATTERN.test(fields.email.trim())) {
    errors.email = 'Enter a valid email address'
  }
  if (!isStrongPassword(fields.password)) {
    errors.password = 'Password does not meet the requirements below'
  }
  if (fields.confirm !== fields.password) {
    errors.confirm = 'Passwords do not match'
  }

  return errors
}

export function validateLogin(fields: Readonly<LoginFields>): LoginErrors {
  const errors: LoginErrors = {}

  if (!fields.key.trim()) {
    errors.key = 'Enter your username or email'
  }
  if (!fields.password) {
    errors.password = 'Enter your password'
  }

  return errors
}

export interface WorkoutForm {
  readonly name: string
}

export type WorkoutFormErrors = Partial<Record<keyof WorkoutForm, string>>

export function validateWorkoutForm(
  form: Readonly<WorkoutForm>,
): WorkoutFormErrors {
  const errors: WorkoutFormErrors = {}
  const name = form.name.trim()

  if (name.length === 0) {
    errors.name = 'Enter a workout name'
  } else if (name.length > 100) {
    errors.name = 'Keep the name under 100 characters'
  }

  return errors
}

export interface ExerciseForm {
  readonly name: string
  readonly target_muscle: string
}

export type ExerciseFormErrors = Partial<Record<keyof ExerciseForm, string>>

export function validateExerciseForm(
  form: Readonly<ExerciseForm>,
): ExerciseFormErrors {
  const errors: ExerciseFormErrors = {}
  const name = form.name.trim()
  const targetMuscle = form.target_muscle.trim()

  if (name.length === 0) {
    errors.name = 'Enter an exercise name'
  } else if (name.length > 100) {
    errors.name = 'Keep the name under 100 characters'
  }

  if (targetMuscle.length === 0) {
    errors.target_muscle = 'Enter a target muscle'
  } else if (targetMuscle.length > 100) {
    errors.target_muscle = 'Keep the target muscle under 100 characters'
  }

  return errors
}

export interface SetFormValues {
  readonly exerciseId: number | null
  readonly weight: string
  readonly reps: string
}

export type SetFormErrors = {
  readonly exercise?: string
  readonly weight?: string
  readonly reps?: string
}

export type SetFormResult =
  | {
      readonly ok: true
      readonly value: {
        readonly exercise_id: number
        readonly weight: number
        readonly reps: number
      }
    }
  | { readonly ok: false; readonly errors: SetFormErrors }

export function parseSetForm(form: Readonly<SetFormValues>): SetFormResult {
  const weight = parseWeightInput(form.weight)
  const reps = parseRepsInput(form.reps)

  const errors: SetFormErrors = {
    ...(form.exerciseId === null ? { exercise: 'Choose an exercise' } : {}),
    ...(weight === null ? { weight: 'Enter a valid weight' } : {}),
    ...(reps === null ? { reps: 'Enter a positive number of reps' } : {}),
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors }
  }

  return {
    ok: true,
    value: {
      exercise_id: form.exerciseId as number,
      weight: weight as number,
      reps: reps as number,
    },
  }
}
