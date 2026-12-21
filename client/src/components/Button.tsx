import type { ButtonHTMLAttributes, ReactNode } from 'react'

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'light'
  | 'danger'
  | 'dangerGhost'

export type ButtonSize = 'sm' | 'md' | 'lg'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: ButtonVariant
  readonly size?: ButtonSize
  readonly full?: boolean
  readonly children: ReactNode
}

const BASE =
  'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition focus-visible:outline-none focus-visible:ring-4 disabled:cursor-not-allowed disabled:opacity-60'

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-dow text-white shadow-sm hover:bg-dow-dark focus-visible:ring-dow/30 font-semibold',
  secondary:
    'border border-steel-300 bg-white text-navy hover:bg-steel-50 focus-visible:ring-dow/30',
  ghost:
    'text-slate-600 hover:bg-steel-100 hover:text-navy focus-visible:ring-slate-500/30',
  light:
    'text-white hover:bg-white/10 focus-visible:ring-white/30',
  danger:
    'bg-red-600 text-white shadow-sm hover:bg-red-700 focus-visible:ring-red-500/30 font-semibold',
  dangerGhost:
    'text-slate-600 hover:text-red-600 focus-visible:ring-red-500/30',
}

const SIZES: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'h-10 px-4 text-sm',
  lg: 'h-11 px-4 text-sm',
}

// oxlint-disable-next-line react/only-export-components -- shared style tokens for Links styled as buttons
export function buttonClasses(
  variant: ButtonVariant,
  size: ButtonSize,
  extra = '',
): string {
  return [BASE, VARIANTS[variant], SIZES[size], extra]
    .filter(Boolean)
    .join(' ')
}

export function Button({
  variant = 'primary',
  size = 'md',
  full = false,
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={[buttonClasses(variant, size, full ? 'w-full' : ''), className]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </button>
  )
}
