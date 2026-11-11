import { Newspaper } from 'lucide-react'

interface EmptyStateProps {
  message?: string
  subMessage?: string
}

export function EmptyState({
  message = "Aucun article trouve",
  subMessage = "Essayez un autre filtre ou revenez plus tard",
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="w-20 h-20 rounded-full bg-surface-muted flex items-center justify-center mb-5">
        <Newspaper className="w-10 h-10 text-text-tertiary" />
      </div>
      <h2 className="font-serif text-2xl text-text-primary mb-2">{message}</h2>
      <p className="text-sm text-text-secondary max-w-sm">{subMessage}</p>
    </div>
  )
}
