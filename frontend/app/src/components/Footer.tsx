import { MoroccanStar } from './MoroccanStar'

export function Footer() {
  return (
    <footer className="bg-ink text-white mt-auto">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 pb-8">
        {/* Top row */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <MoroccanStar size={20} className="text-terracotta" />
              <span className="font-sans text-lg font-bold text-terracotta">Aji</span>
              <span className="font-sans text-lg font-normal text-white">News</span>
            </div>
            <p className="text-sm text-text-tertiary">
              Le moteur de decouverte d'actualites du Maroc
            </p>
          </div>
        </div>

        {/* Links row */}
        <div className="flex flex-wrap gap-6 mb-8">
          {['A propos', 'Sources', 'API', 'Contact'].map((link) => (
            <span
              key={link}
              className="text-sm text-white/70 hover:text-white transition-colors cursor-pointer"
            >
              {link}
            </span>
          ))}
        </div>

        {/* Bottom row */}
        <div className="border-t border-white/10 pt-6">
          <p className="text-xs text-text-tertiary">
            2025 Aji News. Tous droits reserves.
          </p>
        </div>
      </div>
    </footer>
  )
}
