import { useState } from 'react'
import { Button } from './Button'

interface ConfirmButtonProps {
  readonly label: string
  readonly confirmLabel?: string
  readonly onConfirm: () => void
  readonly disabled?: boolean
}

export function ConfirmButton({
  label,
  confirmLabel = 'Yes, delete',
  onConfirm,
  disabled = false,
}: ConfirmButtonProps) {
  const [armed, setArmed] = useState(false)

  if (armed) {
    return (
      <span className="inline-flex items-center gap-1.5">
        <Button
          variant="danger"
          size="sm"
          disabled={disabled}
          onClick={() => {
            setArmed(false)
            onConfirm()
          }}
        >
          {confirmLabel}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={disabled}
          onClick={() => setArmed(false)}
        >
          Cancel
        </Button>
      </span>
    )
  }

  return (
    <Button
      variant="dangerGhost"
      size="sm"
      disabled={disabled}
      onClick={() => setArmed(true)}
    >
      {label}
    </Button>
  )
}
