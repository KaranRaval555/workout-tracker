import { describe, expect, it } from 'vitest'

describe('test infrastructure', () => {
  it('runs in jsdom with jest-dom matchers', () => {
    const el = document.createElement('div')
    el.setAttribute('data-testid', 'probe')
    document.body.appendChild(el)
    expect(el).toBeInTheDocument()
  })
})
