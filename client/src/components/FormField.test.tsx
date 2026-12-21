import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { FormField } from './FormField'

describe('FormField', () => {
  it('associates the label with the input', () => {
    render(<FormField id="name" label="Exercise name" value="" onChange={vi.fn()} />)

    const input = screen.getByLabelText('Exercise name')
    expect(input).toHaveAttribute('id', 'name')
    expect(input).toHaveAttribute('name', 'name')
  })

  it('passes the typed value to onChange', () => {
    const onChange = vi.fn()
    render(<FormField id="name" label="Name" value="" onChange={onChange} />)

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'bench press' },
    })

    expect(onChange).toHaveBeenCalledWith('bench press')
  })

  it('renders no error state by default', () => {
    render(<FormField id="name" label="Name" value="" onChange={vi.fn()} />)

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Name')).not.toHaveAttribute('aria-invalid')
  })

  it('exposes errors via role=alert and aria attributes', () => {
    render(
      <FormField
        id="name"
        label="Name"
        value=""
        onChange={vi.fn()}
        error="Name is required"
      />,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('Name is required')
    const input = screen.getByLabelText('Name')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAttribute('aria-describedby', 'name-error')
  })

  it('renders trailing children such as a password toggle', () => {
    render(
      <FormField id="pw" label="Password" value="" onChange={vi.fn()}>
        <button type="button">toggle</button>
      </FormField>,
    )

    expect(screen.getByRole('button', { name: 'toggle' })).toBeInTheDocument()
  })
})
