import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

interface PlaceholderProps {
  readonly icon: ReactNode
  readonly title: string
  readonly description: string
  readonly showBackLink?: boolean
}

export function Placeholder({
  icon,
  title,
  description,
  showBackLink = true,
}: PlaceholderProps) {
  return (
    <div className="flex flex-col items-center px-4 py-16 text-center sm:py-24">
      <div className="grid h-16 w-16 place-items-center rounded-lg bg-navy text-white">
        {icon}
      </div>
      <span className="mt-6 rounded-full border border-steel-300 bg-steel-100 px-3 py-1 text-xs font-semibold tracking-wide text-navy">
        Coming soon
      </span>
      <h1 className="mt-4 font-display text-2xl font-bold text-navy">
        {title}
      </h1>
      <p className="mt-2 max-w-md text-sm leading-6 text-steel-500">
        {description}
      </p>
      {showBackLink ? (
        <Link
          to="/"
          className="mt-6 rounded text-sm font-medium text-dow transition hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dow"
        >
          Back to dashboard
        </Link>
      ) : null}
    </div>
  )
}
