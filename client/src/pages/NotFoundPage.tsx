import { Link } from 'react-router-dom'
import { buttonClasses } from '../components/Button'
import { DumbbellIcon } from '../components/icons'

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-steel-50 px-4 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-lg bg-navy text-white">
        <DumbbellIcon className="h-6 w-6" />
      </span>
      <p className="mt-6 text-sm font-semibold text-dow">404</p>
      <h1 className="mt-1 font-display text-2xl font-bold text-navy">
        Page not found
      </h1>
      <p className="mt-2 max-w-sm text-sm text-steel-500">
        The page you are looking for does not exist or has moved.
      </p>
      <Link to="/" className={buttonClasses('primary', 'md', 'mt-6')}>
        Back home
      </Link>
    </div>
  )
}
