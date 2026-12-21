import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ExerciseForm } from './ExerciseForm'

describe('ExerciseForm', () => {
  it('renders empty fields by default', () => {
    render(
      <ExerciseForm
        fieldErrors={{}}
        submitting={false}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    expect(screen.getByLabelText('Name')).toHaveValue('')
    expect(screen.getByLabelText('Target muscle')).toHaveValue('')
  })

  it('prefills initial values for editing', () => {
    render(
      <ExerciseForm
        initialValues={{ name: 'Bench Press', targetMuscle: 'Chest' }}
        fieldErrors={{}}
        submitting={false}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    expect(screen.getByLabelText('Name')).toHaveValue('Bench Press')
    expect(screen.getByLabelText('Target muscle')).toHaveValue('Chest')
  })

  it('submits trimmed values', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(
      <ExerciseForm
        fieldErrors={{}}
        submitting={false}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    )

    await user.type(screen.getByLabelText('Name'), '  Row  ')
    await user.type(screen.getByLabelText('Target muscle'), ' Back ')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(onSubmit).toHaveBeenCalledWith({
      name: 'Row',
      targetMuscle: 'Back',
    })
  })

  it('shows field errors passed from the page', () => {
    render(
      <ExerciseForm
        fieldErrors={{ name: 'Enter an exercise name' }}
        submitting={false}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    expect(screen.getByText('Enter an exercise name')).toBeInTheDocument()
  })

  it('calls onCancel from the cancel button', async () => {
    const user = userEvent.setup()
    const onCancel = vi.fn()
    render(
      <ExerciseForm
        fieldErrors={{}}
        submitting={false}
        onSubmit={vi.fn()}
        onCancel={onCancel}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('disables the submit button while submitting', () => {
    render(
      <ExerciseForm
        fieldErrors={{}}
        submitting
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled()
  })
})
