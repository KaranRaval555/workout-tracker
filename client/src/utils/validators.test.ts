import { describe, expect, it } from 'vitest'
import {
  isStrongPassword,
  parseSetForm,
  passwordChecks,
  validateExerciseForm,
  validateLogin,
  validateSignup,
  validateWorkoutForm,
} from './validators'

describe('passwordChecks', () => {
  it('reports every rule as failed for an empty password', () => {
    const checks = passwordChecks('')

    expect(checks).toHaveLength(5)
    expect(checks.every((check) => !check.passed)).toBe(true)
  })

  it('passes all rules for a fully strong password', () => {
    const checks = passwordChecks('Abcdefg1!x')

    expect(checks.every((check) => check.passed)).toBe(true)
  })

  it('fails only the length rule for a short password', () => {
    const checks = passwordChecks('Ab1!x')

    expect(checks.find((check) => check.id === 'length')?.passed).toBe(false)
    expect(
      checks.filter((check) => check.id !== 'length').every((c) => c.passed),
    ).toBe(true)
  })

  it('fails only the number rule when digits are missing', () => {
    const checks = passwordChecks('Abcdefg!xy')

    expect(checks.find((check) => check.id === 'number')?.passed).toBe(false)
    expect(
      checks.filter((check) => check.id !== 'number').every((c) => c.passed),
    ).toBe(true)
  })
})

describe('isStrongPassword', () => {
  it('accepts a 10-character password meeting every rule', () => {
    expect(isStrongPassword('Abcdefg1!x')).toBe(true)
  })

  it('rejects a 9-character password otherwise meeting the rules', () => {
    expect(isStrongPassword('Abcdef1!x')).toBe(false)
  })
})

describe('validateSignup', () => {
  const valid = {
    username: 'karan',
    email: 'karan@example.com',
    password: 'Abcdefg1!x',
    confirm: 'Abcdefg1!x',
  }

  it('returns no errors for a valid payload', () => {
    expect(validateSignup(valid)).toEqual({})
  })

  it('flags a short username', () => {
    expect(validateSignup({ ...valid, username: 'ab' })).toEqual({
      username: expect.any(String),
    })
  })

  it('flags an invalid email', () => {
    expect(validateSignup({ ...valid, email: 'nope' })).toEqual({
      email: expect.any(String),
    })
  })

  it('flags a weak password', () => {
    expect(validateSignup({ ...valid, password: 'short', confirm: 'short' })).toEqual(
      { password: expect.any(String) },
    )
  })

  it('flags a confirm mismatch', () => {
    expect(validateSignup({ ...valid, confirm: 'different' })).toEqual({
      confirm: expect.any(String),
    })
  })
})

describe('validateLogin', () => {
  it('returns no errors for a valid payload', () => {
    expect(validateLogin({ key: 'karan', password: 'secret' })).toEqual({})
  })

  it('accepts whitespace-padded keys after trim semantics', () => {
    expect(validateLogin({ key: '  karan  ', password: 'secret' })).toEqual({})
  })

  it('flags an empty key', () => {
    expect(validateLogin({ key: '', password: 'secret' })).toEqual({
      key: 'Enter your username or email',
    })
  })

  it('flags a whitespace-only key', () => {
    expect(validateLogin({ key: '   ', password: 'secret' })).toEqual({
      key: 'Enter your username or email',
    })
  })

  it('flags an empty password', () => {
    expect(validateLogin({ key: 'karan', password: '' })).toEqual({
      password: 'Enter your password',
    })
  })
})

describe('validateWorkoutForm', () => {
  it('accepts a name between 1 and 100 characters', () => {
    expect(validateWorkoutForm({ name: 'Push day' })).toEqual({})
    expect(validateWorkoutForm({ name: ' x ' })).toEqual({})
  })

  it('flags an empty or whitespace-only name', () => {
    expect(validateWorkoutForm({ name: '' })).toEqual({
      name: 'Enter a workout name',
    })
    expect(validateWorkoutForm({ name: '   ' })).toEqual({
      name: 'Enter a workout name',
    })
  })

  it('flags names over 100 characters', () => {
    const errors = validateWorkoutForm({ name: 'x'.repeat(101) })

    expect(errors.name).toBe('Keep the name under 100 characters')
  })
})

describe('validateExerciseForm', () => {
  it('accepts a valid form', () => {
    expect(
      validateExerciseForm({ name: 'Bench Press', target_muscle: 'Chest' }),
    ).toEqual({})
  })

  it('flags empty fields', () => {
    expect(validateExerciseForm({ name: '', target_muscle: 'Chest' })).toEqual({
      name: 'Enter an exercise name',
    })
    expect(validateExerciseForm({ name: 'Bench', target_muscle: ' ' })).toEqual({
      target_muscle: 'Enter a target muscle',
    })
  })

  it('flags fields over 100 characters', () => {
    const errors = validateExerciseForm({
      name: 'x'.repeat(101),
      target_muscle: 'y'.repeat(101),
    })

    expect(errors.name).toBe('Keep the name under 100 characters')
    expect(errors.target_muscle).toBe(
      'Keep the target muscle under 100 characters',
    )
  })
})

describe('parseSetForm', () => {
  it('parses a valid form into an API payload', () => {
    const result = parseSetForm({
      exerciseId: 4,
      weight: ' 100.5 ',
      reps: '8',
    })

    expect(result).toEqual({
      ok: true,
      value: { exercise_id: 4, weight: 100.5, reps: 8 },
    })
  })

  it('flags a missing exercise selection', () => {
    const result = parseSetForm({ exerciseId: null, weight: '100', reps: '8' })

    expect(result).toEqual({
      ok: false,
      errors: { exercise: 'Choose an exercise' },
    })
  })

  it('flags an invalid weight', () => {
    const result = parseSetForm({ exerciseId: 4, weight: 'heavy', reps: '8' })

    expect(result).toEqual({
      ok: false,
      errors: { weight: 'Enter a valid weight' },
    })
  })

  it('flags invalid reps', () => {
    const result = parseSetForm({ exerciseId: 4, weight: '100', reps: '0' })

    expect(result).toEqual({
      ok: false,
      errors: { reps: 'Enter a positive number of reps' },
    })
  })

  it('collects every error at once', () => {
    const result = parseSetForm({ exerciseId: null, weight: '', reps: '' })

    expect(result).toEqual({
      ok: false,
      errors: {
        exercise: 'Choose an exercise',
        weight: 'Enter a valid weight',
        reps: 'Enter a positive number of reps',
      },
    })
  })
})
