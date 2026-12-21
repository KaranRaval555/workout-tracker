import { describe, expect, it } from 'vitest'
import {
  formatPerformedDate,
  formatWeight,
  parseRepsInput,
  parseWeightInput,
} from './format'

describe('formatWeight', () => {
  it('drops trailing decimal zeros', () => {
    expect(formatWeight('100.50')).toBe('100.5')
    expect(formatWeight('100.00')).toBe('100')
    expect(formatWeight('0.75')).toBe('0.75')
  })

  it('returns the input untouched when it is not numeric', () => {
    expect(formatWeight('heavy')).toBe('heavy')
  })
})

describe('formatPerformedDate', () => {
  it('formats an ISO timestamp as an absolute date', () => {
    expect(formatPerformedDate('2026-10-01T12:34:56.000Z')).toBe('Oct 1, 2026')
  })

  it('returns the input untouched for unparseable values', () => {
    expect(formatPerformedDate('not-a-date')).toBe('not-a-date')
  })
})

describe('parseWeightInput', () => {
  it('parses a non-negative decimal', () => {
    expect(parseWeightInput('100')).toBe(100)
    expect(parseWeightInput(' 82.5 ')).toBe(82.5)
  })

  it('rejects empty, junk, and negative input', () => {
    expect(parseWeightInput('')).toBeNull()
    expect(parseWeightInput('   ')).toBeNull()
    expect(parseWeightInput('100kg')).toBeNull()
    expect(parseWeightInput('-5')).toBeNull()
    expect(parseWeightInput('Infinity')).toBeNull()
  })
})

describe('parseRepsInput', () => {
  it('parses a positive integer', () => {
    expect(parseRepsInput('8')).toBe(8)
    expect(parseRepsInput(' 12 ')).toBe(12)
  })

  it('rejects empty, zero, negative, and fractional input', () => {
    expect(parseRepsInput('')).toBeNull()
    expect(parseRepsInput('0')).toBeNull()
    expect(parseRepsInput('-2')).toBeNull()
    expect(parseRepsInput('8.5')).toBeNull()
  })
})
