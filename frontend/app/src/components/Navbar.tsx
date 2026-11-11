import { useState, useRef, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Search, Menu, X, User, LogOut, BarChart3 } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { MoroccanStar } from './MoroccanStar'

interface NavbarProps {
  searchQuery: string
  onSearchChange: (query: string) => void
}

export function Navbar({ searchQuery, onSearchChange }: NavbarProps) {
  const { isAuthenticated, user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [showMobileSearch, setShowMobileSearch] = useState(false)
  const [showMobileMenu, setShowMobileMenu] = useState(false)
  const [showUserMenu, setShowUserMenu] = useState(false)
  const userMenuRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/' && !showMobileSearch) {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [showMobileSearch])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      // Search functionality - could filter clusters or navigate to search page
      setShowMobileSearch(false)
    }
  }

  const isHome = location.pathname === '/'

  return (
    <>
      <nav className="sticky top-0 z-50 bg-parchment/95 backdrop-blur-xl border-b border-border-default">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          {/* Brand */}
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 shrink-0"
          >
            <MoroccanStar size={20} className="text-terracotta" />
            <span className="font-sans text-lg font-bold text-terracotta">Aji</span>
            <span className="font-sans text-lg font-normal text-text-primary">News</span>
          </button>

          {/* Desktop Search */}
          <form onSubmit={handleSearch} className="hidden sm:flex flex-1 max-w-[400px] mx-8">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-tertiary" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Rechercher un sujet..."
                className="w-full h-10 pl-9 pr-4 bg-surface-muted rounded-button text-sm text-text-primary placeholder:text-text-tertiary border border-transparent focus:border-terracotta focus:bg-white focus:outline-none transition-all"
              />
            </div>
          </form>

          {/* Right Section */}
          <div className="flex items-center gap-2">
            {/* Mobile search toggle */}
            <button
              onClick={() => setShowMobileSearch(!showMobileSearch)}
              className="sm:hidden p-2 rounded-button hover:bg-surface-muted transition-colors"
            >
              {showMobileSearch ? (
                <X className="w-5 h-5 text-text-secondary" />
              ) : (
                <Search className="w-5 h-5 text-text-secondary" />
              )}
            </button>

            {/* Stats link */}
            <button
              onClick={() => navigate('/stats')}
              className="hidden sm:flex items-center gap-1.5 px-3 h-9 rounded-button text-sm font-medium text-text-secondary hover:bg-surface-muted transition-colors"
            >
              <BarChart3 className="w-4 h-4" />
              <span>Stats</span>
            </button>

            {isAuthenticated ? (
              <div className="relative" ref={userMenuRef}>
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center gap-2 px-2 py-1 rounded-button hover:bg-surface-muted transition-colors"
                >
                  <div className="w-8 h-8 rounded-full bg-terracotta/10 flex items-center justify-center">
                    <User className="w-4 h-4 text-terracotta" />
                  </div>
                  <span className="hidden sm:inline text-sm font-medium text-text-primary">
                    {user?.name || 'Utilisateur'}
                  </span>
                </button>

                {showUserMenu && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-card shadow-dropdown border border-border-subtle py-1 z-50">
                    <button
                      onClick={() => {
                        setShowUserMenu(false)
                        navigate('/stats')
                      }}
                      className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-text-secondary hover:bg-sand transition-colors sm:hidden"
                    >
                      <BarChart3 className="w-4 h-4" />
                      Statistiques
                    </button>
                    <div className="sm:hidden border-t border-border-subtle my-1" />
                    <button
                      onClick={() => {
                        setShowUserMenu(false)
                        logout()
                      }}
                      className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-text-secondary hover:bg-sand transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      Se deconnecter
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => navigate('/login')}
                  className="hidden sm:block text-sm font-medium text-terracotta hover:text-terracotta-hover transition-colors px-3 h-9"
                >
                  Se connecter
                </button>
                <button
                  onClick={() => navigate('/register')}
                  className="text-sm font-medium text-white bg-terracotta hover:bg-terracotta-hover transition-colors px-4 h-9 rounded-button"
                >
                  <span className="hidden sm:inline">S'inscrire</span>
                  <span className="sm:hidden">Connexion</span>
                </button>

                {/* Mobile hamburger */}
                <button
                  onClick={() => setShowMobileMenu(!showMobileMenu)}
                  className="sm:hidden p-2 rounded-button hover:bg-surface-muted transition-colors"
                >
                  {showMobileMenu ? (
                    <X className="w-5 h-5 text-text-secondary" />
                  ) : (
                    <Menu className="w-5 h-5 text-text-secondary" />
                  )}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Search Overlay */}
        {showMobileSearch && (
          <div className="sm:hidden px-4 pb-3 border-t border-border-subtle pt-3">
            <form onSubmit={handleSearch} className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-tertiary" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Rechercher un sujet..."
                autoFocus
                className="w-full h-10 pl-9 pr-4 bg-surface-muted rounded-button text-sm text-text-primary placeholder:text-text-tertiary border border-transparent focus:border-terracotta focus:bg-white focus:outline-none transition-all"
              />
            </form>
          </div>
        )}

        {/* Mobile Menu */}
        {showMobileMenu && !isAuthenticated && (
          <div className="sm:hidden px-4 py-3 border-t border-border-subtle bg-parchment">
            <button
              onClick={() => {
                setShowMobileMenu(false)
                navigate('/login')
              }}
              className="w-full text-left py-2.5 text-sm text-text-secondary hover:text-terracotta transition-colors"
            >
              Se connecter
            </button>
            <button
              onClick={() => {
                setShowMobileMenu(false)
                navigate('/register')
              }}
              className="w-full text-left py-2.5 text-sm text-text-secondary hover:text-terracotta transition-colors"
            >
              S'inscrire
            </button>
          </div>
        )}
      </nav>

      {/* Spacer for fixed nav */}
      {!isHome && <div className="h-0" />}
    </>
  )
}
