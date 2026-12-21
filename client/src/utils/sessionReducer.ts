export type SessionStatus = 'loading' | 'authenticated' | 'anonymous'

export interface SessionState {
  readonly status: SessionStatus
  readonly token: string | null
}

export type SessionAction =
  | { readonly type: 'session/restored'; readonly token: string | null }
  | { readonly type: 'session/established'; readonly token: string }
  | { readonly type: 'session/ended' }

export const initialSessionState: SessionState = {
  status: 'loading',
  token: null,
}

export function sessionReducer(
  _state: SessionState,
  action: SessionAction,
): SessionState {
  switch (action.type) {
    case 'session/restored':
      return action.token
        ? { status: 'authenticated', token: action.token }
        : { status: 'anonymous', token: null }
    case 'session/established':
      return { status: 'authenticated', token: action.token }
    case 'session/ended':
      return { status: 'anonymous', token: null }
  }
}
