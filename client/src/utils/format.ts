export function formatWeight(weight: string): string {
  const value = Number.parseFloat(weight)
  if (!Number.isFinite(value)) {
    return weight
  }
  return String(value)
}

export function formatPerformedDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) {
    return iso
  }
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

export function parseWeightInput(raw: string): number | null {
  const trimmed = raw.trim()
  if (trimmed === '') {
    return null
  }
  const value = Number(trimmed)
  if (!Number.isFinite(value) || value < 0) {
    return null
  }
  return value
}

export function parseRepsInput(raw: string): number | null {
  const trimmed = raw.trim()
  if (trimmed === '') {
    return null
  }
  const value = Number(trimmed)
  if (!Number.isInteger(value) || value < 1) {
    return null
  }
  return value
}
