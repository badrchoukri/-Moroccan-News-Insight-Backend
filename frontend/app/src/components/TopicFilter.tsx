const TOPICS = ['Tous', 'Politique', 'Economie', 'Sport', 'Culture', 'Technologie', 'Societe', 'International', 'Sante', 'Environnement']

interface TopicFilterProps {
  activeTopic: string
  onTopicChange: (topic: string) => void
}

export function TopicFilter({ activeTopic, onTopicChange }: TopicFilterProps) {
  return (
    <div className="sticky top-14 z-40 bg-parchment border-b border-border-subtle">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-3">
        <div className="flex gap-2 overflow-x-auto hide-scrollbar">
          {TOPICS.map((topic) => (
            <button
              key={topic}
              onClick={() => onTopicChange(topic)}
              className={`
                shrink-0 h-7 px-3 rounded-chip text-xs font-medium transition-all duration-150
                ${activeTopic === topic
                  ? 'bg-terracotta text-white border border-terracotta'
                  : 'bg-white text-text-secondary border border-border-default hover:bg-surface-muted'
                }
              `}
            >
              {topic}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
