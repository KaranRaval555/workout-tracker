import { apiFetch } from './client'

export interface SignupInput {
  username: string
  email: string
  password: string
}

export interface LoginInput {
  key: string
  password: string
}

export function signup(input: SignupInput): Promise<{ message: string }> {
  return apiFetch<{ message: string }>('/auth/signup', {
    method: 'POST',
    body: input,
  })
}

export function login(input: LoginInput): Promise<{ access_token: string }> {
  return apiFetch<{ access_token: string }>('/auth/login', {
    method: 'POST',
    body: input,
  })
}
