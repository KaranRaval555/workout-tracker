import { describe, expect, it } from 'vitest'
import {
  append,
  failed,
  loading,
  loadReducer,
  mapReady,
  ready,
  removeById,
  replaceById,
  type LoadAction,
  type LoadState,
} from './loadState'

describe('LoadState constructors', () => {
  it('builds each status shape', () => {
    expect(loading()).toEqual({ status: 'loading' })
    expect(failed('boom')).toEqual({ status: 'error', error: 'boom' })
    expect(ready([1, 2])).toEqual({ status: 'ready', data: [1, 2] })
  })
})

describe('mapReady', () => {
  it('applies the updater to ready data', () => {
    const state = mapReady(ready([1, 2]), (items) => [...items, 3])

    expect(state).toEqual({ status: 'ready', data: [1, 2, 3] })
  })

  it('leaves loading and error states untouched', () => {
    const onError: LoadState<number[]> = failed(new Error('x'))

    expect(mapReady(loading<number[]>(), (items) => items)).toEqual({
      status: 'loading',
    })
    expect(mapReady(onError, (items) => items)).toBe(onError)
  })
})

describe('list helpers', () => {
  const a = { id: 1, name: 'a' }
  const b = { id: 2, name: 'b' }

  it('replaceById swaps the matching item without mutating', () => {
    const items = [a, b]
    const next = replaceById(items, { id: 2, name: 'b2' })

    expect(next).toEqual([a, { id: 2, name: 'b2' }])
    expect(items[1]).toBe(b)
  })

  it('replaceById appends when nothing matches', () => {
    expect(replaceById([a], b)).toEqual([a, b])
  })

  it('removeById drops the matching item', () => {
    expect(removeById([a, b], 1)).toEqual([b])
    expect(removeById([a, b], 99)).toEqual([a, b])
  })

  it('append adds to the end', () => {
    expect(append([a], b)).toEqual([a, b])
  })
})

describe('loadReducer', () => {
  it('moves to loading on start', () => {
    const next = loadReducer(
      ready([1]),
      { type: 'load/started' } satisfies LoadAction<number[]>,
    )

    expect(next).toEqual({ status: 'loading' })
  })

  it('stores data on success and the error on failure', () => {
    expect(
      loadReducer(loading<number[]>(), {
        type: 'load/succeeded',
        data: [1],
      }),
    ).toEqual({ status: 'ready', data: [1] })
    expect(
      loadReducer(loading<number[]>(), {
        type: 'load/failed',
        error: 'boom',
      }),
    ).toEqual({ status: 'error', error: 'boom' })
  })

  it('applies a mutate updater only when ready', () => {
    const updater = (items: number[]) => [...items, 9]

    expect(
      loadReducer(ready([1]), { type: 'load/mutated', updater }),
    ).toEqual({ status: 'ready', data: [1, 9] })
    expect(loadReducer(loading<number[]>(), { type: 'load/mutated', updater })).toEqual({
      status: 'loading',
    })
  })

  it('never mutates the previous state', () => {
    const prev = ready([1])
    loadReducer(prev, { type: 'load/mutated', updater: (items) => [...items, 2] })

    expect(prev).toEqual({ status: 'ready', data: [1] })
  })
})
