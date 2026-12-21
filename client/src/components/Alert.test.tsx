import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Alert } from './Alert'

describe('Alert', () => {
  it('announces its message via role=alert', () => {
    render(<Alert>Invalid credentials</Alert>)

    expect(screen.getByRole('alert')).toHaveTextContent('Invalid credentials')
  })
})
