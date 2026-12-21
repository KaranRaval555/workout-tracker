import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listExercises } from '../api/exercises'
import { listWorkoutSets, listWorkouts } from '../api/workouts'
import { Alert } from '../components/Alert'
import { useAuth } from '../context/AuthContext'
import { useResource } from '../hooks/useResource'
import { describeApiError, isSessionExpired } from '../utils/errors'
import { formatPerformedDate } from '../utils/format'
import {
  aggregateSets,
  type RecentStats,
  summarizeSessions,
} from '../utils/stats'

interface FeatureCardProps {
  to: string
  title: string
  description: string
}

function FeatureCard({ to, title, description }: FeatureCardProps) {
  return (
    <Link
      to={to}
      className="group rounded-lg border border-steel-200 bg-white p-5 shadow-sm transition hover:border-steel-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dow"
    >
      <h2 className="font-display text-base font-bold text-navy transition group-hover:text-dow">
        {title}
      </h2>
      <p className="mt-2 text-sm leading-6 text-steel-500">{description}</p>
    </Link>
  )
}

function StatTile({
  label,
  value,
}: {
  readonly label: string
  readonly value: string | number
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-steel-200 bg-white shadow-sm">
      <div aria-hidden="true" className="h-1 bg-navy" />
      <div className="p-4">
        <p className="font-display text-3xl font-bold text-navy">{value}</p>
        <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-steel-500">
          {label}
        </p>
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const { user, token, logout } = useAuth()
  const [now] = useState(() => new Date())
  const workouts = useResource(listWorkouts)
  const library = useResource(listExercises)
  const [recentStats, setRecentStats] = useState<RecentStats | null>(null)

  useEffect(() => {
    if (workouts.state.status !== 'ready' || !token) {
      return
    }
    let cancelled = false
    const latest = [...workouts.state.data]
      .sort((a, b) => b.performed_at.localeCompare(a.performed_at))
      .slice(0, 20)
    Promise.all(latest.map((workout) => listWorkoutSets(workout.id, token)))
      .then((lists) => {
        if (!cancelled) {
          setRecentStats(aggregateSets(lists))
        }
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return
        }
        if (isSessionExpired(error)) {
          logout()
        }
        setRecentStats(null)
      })
    return () => {
      cancelled = true
    }
  }, [workouts.state, token, logout])

  const recent =
    workouts.state.status === 'ready'
      ? [...workouts.state.data]
          .sort((a, b) => b.performed_at.localeCompare(a.performed_at))
          .slice(0, 5)
      : []
  const sessionStats =
    workouts.state.status === 'ready'
      ? summarizeSessions(workouts.state.data, now)
      : null
  const libraryCount =
    library.state.status === 'ready' ? library.state.data.length : null

  return (
    <div className="space-y-8">
      <section>
        <h1 className="font-display text-2xl font-bold text-navy">
          Welcome back{user ? `, ${user.username}` : ''}
        </h1>
        <p className="mt-1.5 text-sm text-steel-500">
          Your training log is taking shape — new features are on the way.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-navy">
          Recent workouts
        </h2>
        {workouts.state.status === 'loading' ? (
          <p
            role="status"
            className="mt-4 rounded-lg border border-steel-200 bg-white p-6 text-center text-sm text-steel-500"
          >
            Loading recent workouts…
          </p>
        ) : workouts.state.status === 'error' ? (
          <div className="mt-4">
            <Alert>{describeApiError(workouts.state.error)}</Alert>
          </div>
        ) : recent.length > 0 ? (
          <ul className="mt-4 overflow-hidden rounded-lg border border-steel-200 bg-white shadow-sm">
            {recent.map((workout) => (
              <li
                key={workout.id}
                className="border-b border-steel-100 last:border-b-0"
              >
                <Link
                  to={`/workouts/${workout.id}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-sm transition hover:bg-steel-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dow"
                >
                  <span className="font-medium text-slate-900">
                    {workout.name}
                  </span>
                  <span className="text-steel-500">
                    {formatPerformedDate(workout.performed_at)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 rounded-lg border border-dashed border-steel-300 bg-white p-6 text-center text-sm text-steel-500">
            No workouts yet
          </p>
        )}
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <FeatureCard
          to="/workouts"
          title="Workouts"
          description="Plan sessions and log every set as you train."
        />
        <FeatureCard
          to="/exercises"
          title="Exercises"
          description="Browse your exercise library and track muscle targets."
        />
      </div>

      <section>
        <h2 className="font-display text-lg font-bold text-navy">Stats</h2>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <StatTile
            label="Sessions"
            value={sessionStats !== null ? sessionStats.sessions : '—'}
          />
          <StatTile
            label="Last 7 days"
            value={sessionStats !== null ? sessionStats.last7Days : '—'}
          />
          <StatTile
            label="Avg / week"
            value={sessionStats !== null ? sessionStats.avgPerWeek : '—'}
          />
          <StatTile
            label="Exercises"
            value={libraryCount !== null ? libraryCount : '—'}
          />
          <StatTile
            label="Recent sets"
            value={recentStats !== null ? recentStats.sets : '—'}
          />
          <StatTile
            label="Recent volume"
            value={recentStats !== null ? `${recentStats.volume} kg` : '—'}
          />
        </div>
      </section>
    </div>
  )
}
