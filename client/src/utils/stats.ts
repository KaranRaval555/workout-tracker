import type { Workout, WorkoutSet } from '../api/types'

export interface SessionStats {
  readonly sessions: number
  readonly last7Days: number
  readonly avgPerWeek: number
}

export interface RecentStats {
  readonly sets: number
  readonly volume: number
}

const DAY_MS = 86_400_000

export function summarizeSessions(
  workouts: readonly Workout[],
  now: Date,
): SessionStats {
  const nowMs = now.getTime()
  let last7Days = 0
  let last28Days = 0
  for (const workout of workouts) {
    const performedMs = Date.parse(workout.performed_at)
    if (Number.isNaN(performedMs)) {
      continue
    }
    if (performedMs >= nowMs - 7 * DAY_MS) {
      last7Days += 1
    }
    if (performedMs >= nowMs - 28 * DAY_MS) {
      last28Days += 1
    }
  }
  return {
    sessions: workouts.length,
    last7Days,
    avgPerWeek: Math.round((last28Days / 4) * 10) / 10,
  }
}

export function aggregateSets(
  setLists: readonly (readonly WorkoutSet[])[],
): RecentStats {
  let sets = 0
  let volume = 0
  for (const list of setLists) {
    sets += list.length
    for (const entry of list) {
      const weight = Number(entry.weight)
      if (Number.isFinite(weight)) {
        volume += weight * entry.reps
      }
    }
  }
  return { sets, volume: Math.round(volume * 10) / 10 }
}
