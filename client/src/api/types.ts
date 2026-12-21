export interface Workout {
  readonly id: number
  readonly user_id: number
  readonly name: string
  readonly performed_at: string
}

export interface Exercise {
  readonly id: number
  readonly user_id: number | null
  readonly name: string
  readonly target_muscle: string | null
  readonly created_at: string
}

export interface WorkoutSet {
  readonly id: number
  readonly workout_id: number
  readonly exercise_id: number
  readonly set_number: number
  readonly weight: string
  readonly reps: number
  readonly rpe: string | null
  readonly created_at: string
}

export interface Message {
  readonly message: string
}
