import type { WorkoutSet } from '../api/types'
import { formatWeight } from '../utils/format'
import { Button } from './Button'
import { ConfirmButton } from './ConfirmButton'

export interface SetTableRow {
  readonly set: WorkoutSet
  readonly exerciseName: string
}

interface SetTableProps {
  readonly rows: readonly SetTableRow[]
  readonly onEdit: (set: WorkoutSet) => void
  readonly onDelete: (set: WorkoutSet) => void
}

export function SetTable({ rows, onEdit, onDelete }: SetTableProps) {
  return (
    <table className="w-full border-collapse text-left text-sm">
      <thead>
        <tr className="border-b border-steel-200 text-xs uppercase text-steel-500">
          <th className="px-3 py-2 font-medium">Set</th>
          <th className="px-3 py-2 font-medium">Exercise</th>
          <th className="px-3 py-2 font-medium">Weight</th>
          <th className="px-3 py-2 font-medium">Reps</th>
          <th className="px-3 py-2 text-right font-medium">
            <span className="sr-only">Actions</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ set, exerciseName }) => (
          <tr key={set.id} className="border-b border-steel-100 last:border-0">
            <td className="px-3 py-2.5 text-slate-900">{set.set_number}</td>
            <td className="px-3 py-2.5 text-slate-700">{exerciseName}</td>
            <td className="px-3 py-2.5 text-slate-700">
              {formatWeight(set.weight)}
            </td>
            <td className="px-3 py-2.5 text-slate-700">{set.reps}</td>
            <td className="px-3 py-2.5 text-right">
              <span className="inline-flex items-center gap-1">
                <Button variant="ghost" size="sm" onClick={() => onEdit(set)}>
                  Edit
                </Button>
                <ConfirmButton
                  label="Delete"
                  onConfirm={() => onDelete(set)}
                />
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
