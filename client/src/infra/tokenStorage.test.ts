import { describe, expect, it } from 'vitest'
import { tokenStorage } from './tokenStorage'

describe('tokenStorage', () => {
  it('round-trips a written token', () => {
    tokenStorage.write('abc.def.ghi')

    expect(tokenStorage.read()).toBe('abc.def.ghi')
  })

  it('reads null when nothing is stored', () => {
    expect(tokenStorage.read()).toBeNull()
  })

  it('clears the stored token', () => {
    tokenStorage.write('abc.def.ghi')

    tokenStorage.clear()

    expect(tokenStorage.read()).toBeNull()
  })
})
