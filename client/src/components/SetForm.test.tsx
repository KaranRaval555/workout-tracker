import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Exercise } from '../api/types'
import { SetForm } from './SetForm'

const bench: Exercise = {
  id: 1,
  user_id: null,
  name: 'Bench Press',
  target_muscle: 'Chest',
  created_at: '2026-10-01T00:00:00.000Z',
}

const squat: Exercise = {
  id: 2,
  user_id: null,
  name: 'Squat',
  target_muscle: 'Quads',
  created_at: '2026-10-01T00:00:00.000Z',
}

describe('SetForm', () => {
  it('renders exercise options and empty inputs', () => {
    render(
      <SetForm
        exercises={[bench, squat]}
        setNumber={1}
        fieldErrors={{}}
        submitting={false}
        onSubmit={vi.fn()}
      />,
    )

    expect(screen.getByLabelText('Exercise')).toHaveValue('')
    expect(screen.getByLabelText('Weight')).toHaveValue('')
    expect(screen.getByLabelText('Reps')).toHaveValue('')
    expect(screen.getByText('Set 1')).toBeInTheDocument()
    expect(
      screen.getByRole('option', { name: 'Bench Press' }),
    ).toBeInTheDocument()
  })

  it('prefills values for editing', () => {
    render(
      <SetForm
        exercises={[bench, squat]}
        initialValues={{ exerciseId: 1, weight: '100.5', reps: '8' }}
        setNumber={3}
        fieldErrors={{}}
        submitting={false}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    expect(screen.getByLabelText('Exercise')).toHaveValue('1')
    expect(screen.getByLabelText('Weight')).toHaveValue('100.5')
    expect(screen.getByLabelText('Reps')).toHaveValue('8')
  })

  it('submits trimmed values', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(
      <SetForm
        exercises={[bench, squat]}
        setNumber={1}
        fieldErrors={{}}
        submitting={false}
        onSubmit={onSubmit}
      />,
    )

    await user.selectOptions(screen.getByLabelText('Exercise'), '2')
    await user.type(screen.getByLabelText('Weight'), ' 100 ')
    await user.type(screen.getByLabelText('Reps'), ' 8 ')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(onSubmit).toHaveBeenCalledWith({
      exerciseId: 2,
      weight: '100',
      reps: '8',
    })
  })

  it('shows an exercise error under the select', () => {
    render(
      <SetForm
        exercises={[bench]}
        setNumber={1}
        fieldErrors={{ exercise: 'Choose an exercise' }}
        submitting={false}
        onSubmit={vi.fn()}
      />,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('Choose an exercise')
  })

  it('calls onCancel from the cancel button in edit mode', async () => {
    const user = userEvent.setup()
    const onCancel = vi.fn()
    render(
      <SetForm
        exercises={[bench]}
        initialValues={{ exerciseId: 1, weight: '100', reps: '8' }}
        setNumber={1}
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
