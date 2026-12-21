import { apiFetch } from './client'
import type { Exercise, Message, Workout, WorkoutSet } from './types'

export interface CreateWorkoutInput {
  readonly name: string
}

export interface AddExerciseInput {
  readonly exercise_id: number
}

export interface CreateSetInput {
  readonly exercise_id: number
  readonly set_number: number
  readonly weight: number
  readonly reps: number
}

export interface UpdateSetInput {
  readonly weight: number
  readonly reps: number
}

export function listWorkouts(token: string): Promise<Workout[]> {
  return apiFetch<Workout[]>('/workouts', { token })
}

export function getWorkout(id: number, token: string): Promise<Workout> {
  return apiFetch<Workout>(`/workouts/${id}`, { token })
}

export function createWorkout(
  input: CreateWorkoutInput,
  token: string,
): Promise<Workout> {
  return apiFetch<Workout>('/workouts', { method: 'POST', body: input, token })
}

export function updateWorkout(
  id: number,
  input: CreateWorkoutInput,
  token: string,
): Promise<Workout> {
  return apiFetch<Workout>(`/workouts/${id}`, {
    method: 'PATCH',
    body: input,
    token,
  })
}

export function deleteWorkout(id: number, token: string): Promise<void> {
  return apiFetch<void>(`/workouts/${id}`, { method: 'DELETE', token })
}

export function addExerciseToWorkout(
  workoutId: number,
  exerciseId: number,
  token: string,
): Promise<Message> {
  return apiFetch<Message>(`/workouts/${workoutId}/exercises`, {
    method: 'POST',
    body: { exercise_id: exerciseId } satisfies AddExerciseInput,
    token,
  })
}

export function listWorkoutExercises(
  id: number,
  token: string,
): Promise<Exercise[]> {
  return apiFetch<Exercise[]>(`/workouts/${id}/exercises`, { token })
}

export function removeExerciseFromWorkout(
  workoutId: number,
  exerciseId: number,
  token: string,
): Promise<void> {
  return apiFetch<void>(`/workouts/${workoutId}/exercises/${exerciseId}`, {
    method: 'DELETE',
    token,
  })
}

export function listWorkoutSets(
  id: number,
  token: string,
): Promise<WorkoutSet[]> {
  return apiFetch<WorkoutSet[]>(`/workouts/${id}/sets`, { token })
}

export function addSet(
  workoutId: number,
  input: CreateSetInput,
  token: string,
): Promise<WorkoutSet> {
  return apiFetch<WorkoutSet>(`/workouts/${workoutId}/sets`, {
    method: 'POST',
    body: input,
    token,
  })
}

export function updateSet(
  id: number,
  input: UpdateSetInput,
  token: string,
): Promise<WorkoutSet> {
  return apiFetch<WorkoutSet>(`/sets/${id}`, {
    method: 'PATCH',
    body: input,
    token,
  })
}

export function deleteSet(id: number, token: string): Promise<void> {
  return apiFetch<void>(`/sets/${id}`, { method: 'DELETE', token })
}
