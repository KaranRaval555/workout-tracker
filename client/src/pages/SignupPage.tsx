import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '../components/Alert'
import { AuthCard } from '../components/AuthCard'
import { Button } from '../components/Button'
import { FormField } from '../components/FormField'
import { PasswordInput } from '../components/PasswordInput'
import { CheckIcon, SpinnerIcon, XIcon } from '../components/icons'
import { useAuth } from '../context/AuthContext'
import { describeAuthError } from '../utils/errors'
import {
  passwordChecks,
  validateSignup,
  type SignupErrors,
} from '../utils/validators'

export default function SignupPage() {
  const { signup } = useAuth()
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [fieldErrors, setFieldErrors] = useState<SignupErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const errors = validateSignup({ username, email, password, confirm })
    setFieldErrors(errors)
    setFormError(null)
    if (Object.keys(errors).length > 0) {
      return
    }

    setSubmitting(true)
    try {
      await signup({
        username: username.trim(),
        email: email.trim(),
        password,
      })
    } catch (error) {
      setFormError(describeAuthError(error, 'signup'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthCard
      title="Create your account"
      subtitle="Start logging your workouts in seconds."
      footer={
        <>
          Already have an account?{' '}
          <Link
            to="/login"
            className="rounded font-medium text-dow transition hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dow"
          >
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {formError ? <Alert>{formError}</Alert> : null}

        <FormField
          id="username"
          label="Username"
          value={username}
          onChange={setUsername}
          error={fieldErrors.username}
          placeholder="at least 5 characters"
          autoComplete="username"
        />

        <FormField
          id="email"
          label="Email"
          type="email"
          value={email}
          onChange={setEmail}
          error={fieldErrors.email}
          placeholder="you@example.com"
          autoComplete="email"
        />

        <div>
          <PasswordInput
            id="password"
            label="Password"
            value={password}
            onChange={setPassword}
            error={fieldErrors.password}
            autoComplete="new-password"
          />
          <ul className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {passwordChecks(password).map((check) => (
              <li
                key={check.id}
                data-pass={check.passed}
                className={`flex items-center gap-2 text-xs ${
                  check.passed ? 'text-emerald-600' : 'text-slate-400'
                }`}
              >
                {check.passed ? (
                  <CheckIcon className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <XIcon className="h-3.5 w-3.5 shrink-0" />
                )}
                {check.label}
              </li>
            ))}
          </ul>
        </div>

        <PasswordInput
          id="confirm"
          label="Confirm password"
          value={confirm}
          onChange={setConfirm}
          error={fieldErrors.confirm}
          autoComplete="new-password"
        />

        <Button type="submit" size="lg" full disabled={submitting}>
          {submitting ? <SpinnerIcon /> : null}
          {submitting ? 'Creating account…' : 'Create account'}
        </Button>
      </form>
    </AuthCard>
  )
}
