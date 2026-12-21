import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '../components/Alert'
import { AuthCard } from '../components/AuthCard'
import { Button } from '../components/Button'
import { FormField } from '../components/FormField'
import { PasswordInput } from '../components/PasswordInput'
import { SpinnerIcon } from '../components/icons'
import { useAuth } from '../context/AuthContext'
import { describeAuthError } from '../utils/errors'
import { validateLogin, type LoginErrors } from '../utils/validators'

export default function LoginPage() {
  const { login } = useAuth()
  const [key, setKey] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<LoginErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const errors = validateLogin({ key, password })
    setFieldErrors(errors)
    setFormError(null)
    if (Object.keys(errors).length > 0) {
      return
    }

    setSubmitting(true)
    try {
      await login(key.trim(), password)
    } catch (error) {
      setFormError(describeAuthError(error, 'login'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Sign in to keep your training on track."
      footer={
        <>
          Don&apos;t have an account?{' '}
          <Link
            to="/signup"
            className="rounded font-medium text-dow transition hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dow"
          >
            Sign up
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {formError ? <Alert>{formError}</Alert> : null}

        <FormField
          id="key"
          label="Username or email"
          value={key}
          onChange={setKey}
          error={fieldErrors.key}
          placeholder="you@example.com"
          autoComplete="username"
        />

        <PasswordInput
          id="password"
          label="Password"
          value={password}
          onChange={setPassword}
          error={fieldErrors.password}
          autoComplete="current-password"
        />

        <Button type="submit" size="lg" full disabled={submitting}>
          {submitting ? <SpinnerIcon /> : null}
          {submitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
    </AuthCard>
  )
}
