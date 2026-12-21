import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type ReactNode,
} from 'react'
import {
  login as loginRequest,
  signup as signupRequest,
  type SignupInput,
} from '../api/auth'
import { tokenStorage } from '../infra/tokenStorage'
import { decodeJwtClaims, sanitizeToken, type AuthUser } from '../utils/jwt'
import {
  initialSessionState,
  sessionReducer,
  type SessionStatus,
} from '../utils/sessionReducer'

interface AuthContextValue {
  status: SessionStatus
  user: AuthUser | null
  token: string | null
  login: (key: string, password: string) => Promise<void>
  signup: (input: SignupInput) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, dispatch] = useReducer(sessionReducer, initialSessionState)

  useEffect(() => {
    const stored = tokenStorage.read()
    const valid = sanitizeToken(stored)
    if (stored && !valid) {
      tokenStorage.clear()
    }
    dispatch({ type: 'session/restored', token: valid })
  }, [])

  const user = useMemo(
    () => (session.token ? decodeJwtClaims(session.token) : null),
    [session.token],
  )

  const login = useCallback(async (key: string, password: string) => {
    const { access_token } = await loginRequest({ key, password })
    const valid = sanitizeToken(access_token)
    if (!valid) {
      throw new Error('The server returned an invalid session token')
    }
    tokenStorage.write(valid)
    dispatch({ type: 'session/established', token: valid })
  }, [])

  const signup = useCallback(
    async (input: SignupInput) => {
      await signupRequest(input)
      await login(input.username, input.password)
    },
    [login],
  )

  const logout = useCallback(() => {
    tokenStorage.clear()
    dispatch({ type: 'session/ended' })
  }, [])

  const value = useMemo(
    () => ({
      status: session.status,
      user,
      token: session.token,
      login,
      signup,
      logout,
    }),
    [session.status, session.token, user, login, signup, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// oxlint-disable-next-line react/only-export-components -- hook belongs with its provider for fast refresh
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
