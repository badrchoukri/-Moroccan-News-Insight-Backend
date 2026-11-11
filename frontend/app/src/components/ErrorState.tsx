import { AlertTriangle, RefreshCw } from 'lucide-react'

interface ErrorStateProps {
  message?: string
  onRetry?: () => void
}

export function ErrorState({
  message = "Erreur de chargement",
  onRetry,
}: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="w-20 h-20 rounded-full bg-terracotta/10 flex items-center justify-center mb-5">
        <AlertTriangle className="w-10 h-10 text-terracotta" />
      </div>
      <h2 className="font-serif text-2xl text-text-primary mb-2">{message}</h2>
      <p className="text-sm text-text-secondary mb-5">Veuillez reessayer</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="flex items-center gap-2 px-5 py-2.5 bg-terracotta text-white text-sm font-medium rounded-button hover:bg-terracotta-hover transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Reessayer
        </button>
      )}
    </div>
  )
}
