export function SkeletonCard() {
  return (
    <div className="bg-white border border-border-default rounded-card shadow-card overflow-hidden">
      {/* Image skeleton */}
      <div className="w-full aspect-[16/9] bg-surface-muted animate-skeleton-pulse" />
      {/* Content skeleton */}
      <div className="p-5 flex flex-col gap-3">
        {/* Headline */}
        <div className="h-4 bg-surface-muted rounded animate-skeleton-pulse w-full" />
        <div className="h-4 bg-surface-muted rounded animate-skeleton-pulse w-4/5" />
        {/* Summary */}
        <div className="h-3 bg-surface-muted rounded animate-skeleton-pulse w-full mt-1" />
        <div className="h-3 bg-surface-muted rounded animate-skeleton-pulse w-full" />
        <div className="h-3 bg-surface-muted rounded animate-skeleton-pulse w-2/3" />
        {/* Source row */}
        <div className="flex items-center gap-2 mt-1">
          <div className="h-3 bg-surface-muted rounded animate-skeleton-pulse w-16" />
          <div className="flex gap-1">
            {[1, 2, 3].map((i) => (
              <div key={i} className="w-5 h-5 rounded-full bg-surface-muted animate-skeleton-pulse" />
            ))}
          </div>
        </div>
        {/* Meta row */}
        <div className="flex items-center justify-between mt-1">
          <div className="h-3 bg-surface-muted rounded animate-skeleton-pulse w-20" />
          <div className="h-3 bg-surface-muted rounded animate-skeleton-pulse w-16" />
        </div>
      </div>
    </div>
  )
}
