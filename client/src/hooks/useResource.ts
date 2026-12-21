import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { isSessionExpired } from '../utils/errors'
import { loading, loadReducer, type LoadState } from '../utils/loadState'

export interface Resource<T> {
  readonly state: LoadState<T>
  readonly reload: () => void
  readonly mutate: (updater: (data: T) => T) => void
}

export function useResource<T>(
  loader: (token: string) => Promise<T>,
): Resource<T> {
  const { token, logout } = useAuth()
  const [state, dispatch] = useReducer(loadReducer<T>, loading<T>())
  const [tick, setTick] = useState(0)
  const loaderRef = useRef(loader)

  useEffect(() => {
    loaderRef.current = loader
  })

  useEffect(() => {
    if (!token) {
      return
    }
    let cancelled = false
    dispatch({ type: 'load/started' })
    loaderRef
      .current(token)
      .then((data) => {
        if (!cancelled) {
          dispatch({ type: 'load/succeeded', data })
        }
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return
        }
        dispatch({ type: 'load/failed', error })
        if (isSessionExpired(error)) {
          logout()
        }
      })
    return () => {
      cancelled = true
    }
  }, [token, tick, logout])

  const reload = useCallback(() => setTick((value) => value + 1), [])
  const mutate = useCallback(
    (updater: (data: T) => T) =>
      dispatch({ type: 'load/mutated', updater }),
    [],
  )

  return { state, reload, mutate }
}
