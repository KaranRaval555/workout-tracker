import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AuthCard } from './AuthCard'

describe('AuthCard', () => {
  it('renders the title, subtitle, and footer', () => {
    render(
      <AuthCard
        title="Welcome back"
        subtitle="Sign in to continue"
        footer="Need an account?"
      >
        <button type="button">Sign in</button>
      </AuthCard>,
    )

    expect(
      screen.getByRole('heading', { name: 'Welcome back', level: 1 }),
    ).toBeInTheDocument()
    expect(screen.getByText('Sign in to continue')).toBeInTheDocument()
    expect(screen.getByText('Need an account?')).toBeInTheDocument()
  })

  it('renders its children', () => {
    render(
      <AuthCard title="t" subtitle="s" footer="f">
        <button type="button">submit me</button>
      </AuthCard>,
    )

    expect(screen.getByRole('button', { name: 'submit me' })).toBeInTheDocument()
  })
})
