import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Button } from './Button'
import { DumbbellIcon, LogOutIcon } from './icons'

interface NavItem {
  readonly to: string
  readonly label: string
  readonly end?: boolean
}

const navItems: readonly NavItem[] = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/workouts', label: 'Workouts' },
  { to: '/exercises', label: 'Exercises' },
]

function NavLinks({ className = '' }: { className?: string }) {
  return (
    <nav aria-label="Main navigation" className={className}>
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
            `rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition ${
              isActive
                ? 'bg-steel-100 text-navy shadow-[inset_0_-2px_0_0_var(--color-dow)]'
                : 'text-slate-600 hover:bg-steel-100 hover:text-navy'
            }`
          }
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  )
}

export function Navbar() {
  const { user, logout } = useAuth()
  const initial = user ? user.username.charAt(0).toUpperCase() : '?'

  return (
    <header className="sticky top-0 z-40 border-b border-steel-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex h-16 items-center justify-between gap-3">
          <NavLink
            to="/"
            className="flex items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dow/40"
          >
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-navy text-white">
              <DumbbellIcon className="h-4 w-4" />
            </span>
            <span className="font-display text-base font-bold tracking-tight text-navy">
              Workout Tracker
            </span>
          </NavLink>

          <NavLinks className="hidden items-center gap-1 sm:flex" />

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-steel-300 text-xs font-semibold text-navy">
                {initial}
              </span>
              <span className="hidden max-w-36 truncate text-sm font-medium text-slate-600 sm:inline">
                {user?.username}
              </span>
            </div>
            <Button variant="secondary" size="sm" onClick={logout}>
              <LogOutIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Log out</span>
            </Button>
          </div>
        </div>

        <NavLinks className="flex items-center gap-1 overflow-x-auto pb-2 sm:hidden" />
      </div>
    </header>
  )
}
