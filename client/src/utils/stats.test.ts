import { describe, expect, it } from 'vitest'
import type { Workout, WorkoutSet } from '../api/types'
import { aggregateSets, summarizeSessions } from './stats'

const NOW = new Date('2026-10-04T12:00:00.000Z')

function daysAgo(n: number): string {
  return new Date(NOW.getTime() - n * 86_400_000).toISOString()
}

function workout(id: number, performed_at: string): Workout {
  return { id, user_id: 7, name: `W${id}`, performed_at }
}

function set(weight: string, reps: number): WorkoutSet {
  return {
    id: 1,
    workout_id: 1,
    exercise_id: 1,
    set_number: 1,
    weight,
    reps,
    rpe: null,
    created_at: '2026-10-01T00:00:00.000Z',
  }
}

describe('summarizeSessions', () => {
  it('returns zeros for no workouts', () => {
    expect(summarizeSessions([], NOW)).toEqual({
      sessions: 0,
      last7Days: 0,
      avgPerWeek: 0,
    })
  })

  it('counts sessions in the 7-day and 28-day windows', () => {
    const workouts = [
      workout(1, daysAgo(1)),
      workout(2, daysAgo(6)),
      workout(3, daysAgo(10)),
      workout(4, daysAgo(27)),
      workout(5, daysAgo(40)),
    ]

    expect(summarizeSessions(workouts, NOW)).toEqual({
      sessions: 5,
      last7Days: 2,
      avgPerWeek: 1,
    })
  })

  it('rounds the weekly average to one decimal', () => {
    const workouts = [workout(1, daysAgo(1)), workout(2, daysAgo(2))]

    expect(summarizeSessions(workouts, NOW).avgPerWeek).toBe(0.5)
  })

  it('excludes workouts outside the 28-day window from the average', () => {
    const workouts = [workout(1, daysAgo(30)), workout(2, daysAgo(31))]

    expect(summarizeSessions(workouts, NOW).avgPerWeek).toBe(0)
  })
})

describe('aggregateSets', () => {
  it('sums set counts and volume across workouts', () => {
    const result = aggregateSets([
      [set('100.50', 8), set('50', 10)],
      [set('20', 5)],
    ])

    expect(result).toEqual({ sets: 3, volume: 1404 })
  })

  it('returns zeros for no sets', () => {
    expect(aggregateSets([[], []])).toEqual({ sets: 0, volume: 0 })
  })

  it('ignores non-numeric weights instead of producing NaN', () => {
    const result = aggregateSets([[set('not-a-number', 8), set('10', 3)]])

    expect(result).toEqual({ sets: 2, volume: 30 })
  })
})
