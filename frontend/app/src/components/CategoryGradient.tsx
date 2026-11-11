const CATEGORY_GRADIENTS: Record<string, { from: string; to: string }> = {
  Politique: { from: '#C8543D', to: '#8B3A2A' },
  Economie: { from: '#C9A84C', to: '#9A7E3A' },
  Sport: { from: '#7A8B5C', to: '#5A6B42' },
  Technologie: { from: '#5B8DB8', to: '#3A6B8F' },
  Culture: { from: '#9B6B9E', to: '#7A4B7D' },
  Societe: { from: '#8B6B5A', to: '#6B4B3A' },
  International: { from: '#6B8B9B', to: '#4B6B7B' },
  Sante: { from: '#5B9B7A', to: '#3A7B5A' },
  Environnement: { from: '#7A9B5B', to: '#5A7B3B' },
}

export function getCategoryGradient(topicLabel: string): { from: string; to: string } {
  return CATEGORY_GRADIENTS[topicLabel] || { from: '#8C8478', to: '#5C554D' }
}

interface CategoryFallbackProps {
  topicLabel: string
  className?: string
}

export function CategoryFallback({ topicLabel, className = '' }: CategoryFallbackProps) {
  const gradient = getCategoryGradient(topicLabel)
  return (
    <div
      className={`w-full h-full flex items-center justify-center ${className}`}
      style={{
        background: `linear-gradient(135deg, ${gradient.from}, ${gradient.to})`,
      }}
    >
      <span className="font-serif text-2xl text-white/60">{topicLabel}</span>
    </div>
  )
}
