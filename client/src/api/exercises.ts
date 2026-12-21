import { apiFetch } from './client'
import type { Exercise, Message } from './types'

export interface ExerciseInput {
  readonly name: string
  readonly target_muscle: string
}

export function listExercises(token: string): Promise<Exercise[]> {
  return apiFetch<Exercise[]>('/exercises', { token })
}

export function getExercise(id: number, token: string): Promise<Exercise> {
  return apiFetch<Exercise>(`/exercises/${id}`, { token })
}

export function createExercise(
  input: ExerciseInput,
  token: string,
): Promise<Message> {
  return apiFetch<Message>('/exercises', { method: 'POST', body: input, token })
}

export function updateExercise(
  id: number,
  input: ExerciseInput,
  token: string,
): Promise<Exercise> {
  return apiFetch<Exercise>(`/exercises/${id}`, {
    method: 'PATCH',
    body: input,
    token,
  })
}

export function deleteExercise(id: number, token: string): Promise<void> {
  return apiFetch<void>(`/exercises/${id}`, { method: 'DELETE', token })
}
