import { useState } from 'react'
import { FormField } from './FormField'
import { EyeIcon, EyeOffIcon } from './icons'

interface PasswordInputProps {
  readonly id: string
  readonly label: string
  readonly value: string
  readonly onChange: (value: string) => void
  readonly error?: string | undefined
  readonly placeholder?: string
  readonly autoComplete?: string
}

export function PasswordInput({
  id,
  label,
  value,
  onChange,
  error,
  placeholder,
  autoComplete,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false)

  return (
    <FormField
      id={id}
      label={label}
      value={value}
      onChange={onChange}
      type={visible ? 'text' : 'password'}
      error={error}
      placeholder={placeholder}
      autoComplete={autoComplete}
    >
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-slate-400 transition hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dow"
      >
        {visible ? (
          <EyeOffIcon className="h-4.5 w-4.5" />
        ) : (
          <EyeIcon className="h-4.5 w-4.5" />
        )}
      </button>
    </FormField>
  )
}
