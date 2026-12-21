export type LoadState<T> =
  | { readonly status: 'loading' }
  | { readonly status: 'error'; readonly error: unknown }
  | { readonly status: 'ready'; readonly data: T }

export type LoadAction<T> =
  | { readonly type: 'load/started' }
  | { readonly type: 'load/succeeded'; readonly data: T }
  | { readonly type: 'load/failed'; readonly error: unknown }
  | { readonly type: 'load/mutated'; readonly updater: (data: T) => T }

export function loading<T>(): LoadState<T> {
  return { status: 'loading' }
}

export function failed<T>(error: unknown): LoadState<T> {
  return { status: 'error', error }
}

export function ready<T>(data: T): LoadState<T> {
  return { status: 'ready', data }
}

export function mapReady<T, U>(
  state: LoadState<T>,
  updater: (data: T) => U,
): LoadState<U> {
  if (state.status === 'ready') {
    return ready(updater(state.data))
  }
  return state as LoadState<U>
}

interface Identifiable {
  readonly id: number
}

export function replaceById<T extends Identifiable>(
  items: readonly T[],
  item: T,
): T[] {
  if (items.some((existing) => existing.id === item.id)) {
    return items.map((existing) => (existing.id === item.id ? item : existing))
  }
  return [...items, item]
}

export function removeById<T extends Identifiable>(
  items: readonly T[],
  id: number,
): T[] {
  return items.filter((item) => item.id !== id)
}

export function append<T>(items: readonly T[], item: T): T[] {
  return [...items, item]
}

export function loadReducer<T>(
  state: LoadState<T>,
  action: LoadAction<T>,
): LoadState<T> {
  switch (action.type) {
    case 'load/started':
      return loading()
    case 'load/succeeded':
      return ready(action.data)
    case 'load/failed':
      return failed(action.error)
    case 'load/mutated':
      return mapReady(state, action.updater)
  }
}
