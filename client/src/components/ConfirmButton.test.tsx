import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ConfirmButton } from './ConfirmButton'

describe('ConfirmButton', () => {
  it('starts as a single button with the label', () => {
    render(<ConfirmButton label="Delete" onConfirm={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Delete' })).toHaveAttribute(
      'type',
      'button',
    )
    expect(screen.queryByRole('button', { name: 'Yes, delete' })).toBeNull()
  })

  it('arms on first click without confirming', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    render(<ConfirmButton label="Delete" onConfirm={onConfirm} />)

    await user.click(screen.getByRole('button', { name: 'Delete' }))

    expect(screen.getByRole('button', { name: 'Yes, delete' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull()
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('confirms and returns to idle on the second click', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    render(<ConfirmButton label="Delete" onConfirm={onConfirm} />)

    await user.click(screen.getByRole('button', { name: 'Delete' }))
    await user.click(screen.getByRole('button', { name: 'Yes, delete' }))

    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument()
  })

  it('cancels without calling onConfirm', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    render(<ConfirmButton label="Delete" onConfirm={onConfirm} />)

    await user.click(screen.getByRole('button', { name: 'Delete' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(onConfirm).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument()
  })

  it('uses a custom confirm label when given', async () => {
    const user = userEvent.setup()
    render(
      <ConfirmButton
        label="Remove"
        confirmLabel="Yes, remove"
        onConfirm={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Remove' }))

    expect(
      screen.getByRole('button', { name: 'Yes, remove' }),
    ).toBeInTheDocument()
  })

  it('stays disabled while disabled', async () => {
    render(<ConfirmButton label="Delete" onConfirm={vi.fn()} disabled />)

    expect(screen.getByRole('button', { name: 'Delete' })).toBeDisabled()
  })
})
