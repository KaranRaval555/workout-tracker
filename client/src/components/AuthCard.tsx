import type { ReactNode } from 'react'
import { DumbbellIcon } from './icons'

interface AuthCardProps {
  readonly title: string
  readonly subtitle: string
  readonly children: ReactNode
  readonly footer: ReactNode
}

export function AuthCard({ title, subtitle, children, footer }: AuthCardProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-steel-50 px-4 py-10">
      <div className="flex w-full max-w-md flex-col items-center">
        <div className="flex items-center gap-2.5">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-navy text-white">
            <DumbbellIcon className="h-5 w-5" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-navy">
            Workout Tracker
          </span>
        </div>

        <div className="mt-8 w-full rounded-lg border border-steel-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="text-center">
            <h1 className="font-display text-xl font-bold text-navy">
              {title}
            </h1>
            <p className="mt-1.5 text-sm text-steel-500">{subtitle}</p>
          </div>
          <div className="mt-6">{children}</div>
        </div>

        <p className="mt-6 text-center text-sm text-slate-500">{footer}</p>
      </div>
    </div>
  )
}
