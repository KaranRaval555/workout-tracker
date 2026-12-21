import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { WorkoutSet } from '../api/types'
import { SetTable } from './SetTable'

const benchSet: WorkoutSet = {
  id: 10,
  workout_id: 1,
  exercise_id: 1,
  set_number: 2,
  weight: '100.50',
  reps: 8,
  rpe: null,
  created_at: '2026-10-01T00:00:00.000Z',
}

const row = { set: benchSet, exerciseName: 'Bench Press' }

describe('SetTable', () => {
  it('renders set number, exercise, formatted weight, and reps', () => {
    render(<SetTable rows={[row]} onEdit={vi.fn()} onDelete={vi.fn()} />)

    expect(screen.getByRole('cell', { name: '2' })).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: 'Bench Press' })).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: '100.5' })).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: '8' })).toBeInTheDocument()
  })

  it('calls onEdit from the edit button', async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    render(<SetTable rows={[row]} onEdit={onEdit} onDelete={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'Edit' }))

    expect(onEdit).toHaveBeenCalledWith(benchSet)
  })

  it('calls onDelete after inline confirmation', async () => {
    const user = userEvent.setup()
    const onDelete = vi.fn()
    render(<SetTable rows={[row]} onEdit={vi.fn()} onDelete={onDelete} />)

    await user.click(screen.getByRole('button', { name: 'Delete' }))
    await user.click(screen.getByRole('button', { name: 'Yes, delete' }))

    expect(onDelete).toHaveBeenCalledWith(benchSet)
  })
})
