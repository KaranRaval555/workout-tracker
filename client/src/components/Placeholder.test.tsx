import { render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { Placeholder } from './Placeholder'

function renderPlaceholder(
  props: Partial<ComponentProps<typeof Placeholder>> = {},
) {
  return render(
    <MemoryRouter>
      <Placeholder
        icon={<span data-testid="icon" />}
        title="Workouts"
        description="Coming to a dashboard near you."
        {...props}
      />
    </MemoryRouter>,
  )
}

describe('Placeholder', () => {
  it('renders icon, badge, title, and description', () => {
    renderPlaceholder()

    expect(screen.getByTestId('icon')).toBeInTheDocument()
    expect(screen.getByText('Coming soon')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Workouts', level: 1 }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Coming to a dashboard near you.'),
    ).toBeInTheDocument()
  })

  it('shows a back link by default', () => {
    renderPlaceholder()

    expect(
      screen.getByRole('link', { name: 'Back to dashboard' }),
    ).toHaveAttribute('href', '/')
  })

  it('hides the back link when disabled', () => {
    renderPlaceholder({ showBackLink: false })

    expect(
      screen.queryByRole('link', { name: 'Back to dashboard' }),
    ).not.toBeInTheDocument()
  })
})
