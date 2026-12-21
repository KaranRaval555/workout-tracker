import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './Button'

describe('Button', () => {
  it('renders its children', () => {
    render(<Button>Save</Button>)

    expect(
      screen.getByRole('button', { name: 'Save' }),
    ).toBeInTheDocument()
  })

  it('fires the click handler', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()

    render(
      <Button variant="secondary" onClick={onClick}>
        Add
      </Button>,
    )
    await user.click(screen.getByRole('button', { name: 'Add' }))

    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('does not fire when disabled', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()

    render(
      <Button disabled onClick={onClick}>
        Save
      </Button>,
    )
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(onClick).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
  })

  it('defaults to type="button" so it never submits forms by accident', () => {
    render(<Button>Cancel</Button>)

    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveAttribute(
      'type',
      'button',
    )
  })

  it('forwards an explicit type="submit"', () => {
    render(
      <Button type="submit">Save</Button>,
    )

    expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute(
      'type',
      'submit',
    )
  })

  it('applies the variant tokens', () => {
    const { rerender } = render(<Button>One</Button>)
    expect(
      screen.getByRole('button', { name: 'One' }).className,
    ).toContain('bg-dow')

    rerender(<Button variant="secondary">Two</Button>)
    expect(
      screen.getByRole('button', { name: 'Two' }).className,
    ).toContain('border-steel-300')

    rerender(<Button variant="danger">Three</Button>)
    expect(
      screen.getByRole('button', { name: 'Three' }).className,
    ).toContain('bg-red-600')

    rerender(<Button variant="ghost">Four</Button>)
    expect(
      screen.getByRole('button', { name: 'Four' }).className,
    ).toContain('text-slate-600')

    rerender(<Button variant="light">Five</Button>)
    expect(
      screen.getByRole('button', { name: 'Five' }).className,
    ).toContain('text-white')
  })

  it('always disables consistently', () => {
    render(<Button>Save</Button>)

    const className = screen.getByRole('button', { name: 'Save' }).className
    expect(className).toContain('disabled:opacity-60')
    expect(className).toContain('disabled:cursor-not-allowed')
  })

  it('adds w-full when full is set', () => {
    render(<Button full>Sign in</Button>)

    expect(screen.getByRole('button', { name: 'Sign in' }).className).toContain(
      'w-full',
    )
  })

  it('merges a custom className', () => {
    render(<Button className="mt-8">Save</Button>)

    expect(screen.getByRole('button', { name: 'Save' }).className).toContain(
      'mt-8',
    )
  })
})
