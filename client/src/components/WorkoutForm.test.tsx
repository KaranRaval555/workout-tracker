import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { WorkoutForm } from './WorkoutForm'

describe('WorkoutForm', () => {
  it('renders an empty name field by default', () => {
    render(
      <WorkoutForm
        fieldErrors={{}}
        submitting={false}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    expect(screen.getByLabelText('Workout name')).toHaveValue('')
  })

  it('prefills an initial value for renaming', () => {
    render(
      <WorkoutForm
        initialValues={{ name: 'Push day' }}
        fieldErrors={{}}
        submitting={false}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    expect(screen.getByLabelText('Workout name')).toHaveValue('Push day')
  })

  it('submits the trimmed name', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(
      <WorkoutForm
        fieldErrors={{}}
        submitting={false}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    )

    await user.type(screen.getByLabelText('Workout name'), '  Legs  ')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(onSubmit).toHaveBeenCalledWith('Legs')
  })

  it('shows a field error passed from the page', () => {
    render(
      <WorkoutForm
        fieldErrors={{ name: 'Enter a workout name' }}
        submitting={false}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    expect(screen.getByText('Enter a workout name')).toBeInTheDocument()
  })

  it('calls onCancel from the cancel button', async () => {
    const user = userEvent.setup()
    const onCancel = vi.fn()
    render(
      <WorkoutForm
        fieldErrors={{}}
        submitting={false}
        onSubmit={vi.fn()}
        onCancel={onCancel}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })
})
