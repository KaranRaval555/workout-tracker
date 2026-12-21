import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { PasswordInput } from './PasswordInput'

describe('PasswordInput', () => {
  it('starts hidden with a reveal control', () => {
    render(
      <PasswordInput id="pw" label="Password" value="" onChange={vi.fn()} />,
    )

    expect(screen.getByLabelText('Password')).toHaveAttribute(
      'type',
      'password',
    )
    expect(
      screen.getByRole('button', { name: 'Show password' }),
    ).toBeInTheDocument()
  })

  it('toggles visibility and the accessible name', async () => {
    const user = userEvent.setup()
    render(
      <PasswordInput id="pw" label="Password" value="abc" onChange={vi.fn()} />,
    )

    await user.click(screen.getByRole('button', { name: 'Show password' }))
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'text')

    await user.click(screen.getByRole('button', { name: 'Hide password' }))
    expect(screen.getByLabelText('Password')).toHaveAttribute(
      'type',
      'password',
    )
  })
})
