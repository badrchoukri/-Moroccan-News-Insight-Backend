import { useState } from 'react'
import { ChevronDown, Zap, Newspaper, BarChart3 } from 'lucide-react'
import { DailyBriefing } from './DailyBriefing'
import { PublisherSpotlight } from './PublisherSpotlight'
import { LanguageAnalytics } from './LanguageAnalytics'

interface AccordionItemProps {
  icon: React.ReactNode
  iconBg: string
  title: string
  children: React.ReactNode
  defaultOpen?: boolean
}

function MobileAccordionItem({ icon, iconBg, title, children, defaultOpen = false }: AccordionItemProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen)

  return (
    <div className="sidebar-glass rounded-card overflow-hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-sand/50 transition-colors"
      >
        <div className="flex items-center gap-2.5">
          <div className={`w-6 h-6 rounded-chip ${iconBg} flex items-center justify-center`}>
            {icon}
          </div>
          <span className="font-sans text-sm font-semibold text-text-primary">{title}</span>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-text-tertiary transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>
      <div
        className="overflow-hidden transition-all duration-300 ease-in-out"
        style={{
          maxHeight: isOpen ? '800px' : '0',
          opacity: isOpen ? 1 : 0,
        }}
      >
        <div className="px-4 pb-4">
          {children}
        </div>
      </div>
    </div>
  )
}

function MobileBriefingContent() {
  return <DailyBriefing />
}

function MobilePublishersContent() {
  return <PublisherSpotlight />
}

function MobileLanguageContent() {
  return <LanguageAnalytics />
}

export function MobileSidebars() {
  return (
    <div className="flex flex-col gap-3 mb-4">
      <MobileAccordionItem
        icon={<Zap className="w-3.5 h-3.5 text-terracotta" />}
        iconBg="bg-terracotta/10"
        title="Le rappel 60s"
        defaultOpen={true}
      >
        <MobileBriefingContent />
      </MobileAccordionItem>

      <MobileAccordionItem
        icon={<Newspaper className="w-3.5 h-3.5 text-olive" />}
        iconBg="bg-olive/10"
        title="A la une"
      >
        <MobilePublishersContent />
      </MobileAccordionItem>

      <MobileAccordionItem
        icon={<BarChart3 className="w-3.5 h-3.5 text-gold" />}
        iconBg="bg-gold/10"
        title="Langues du jour"
      >
        <MobileLanguageContent />
      </MobileAccordionItem>
    </div>
  )
}
