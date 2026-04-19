import { useState, useEffect } from 'react';
import { Menu, X, Sparkles, UserCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navLinks = [
  { label: 'Dashboard', href: '#clusters' },
  { label: 'Clusters', href: '#clusters' },
  { label: 'Analyse', href: '#stats' },
  { label: 'À propos', href: '#how-it-works' },
];

export function Navigation() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { interactionCount, getColdStartLabel } = useAuth();
  const { isPersonalized } = getColdStartLabel('cold_start');

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <nav 
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled 
          ? 'h-16 glass shadow-lg' 
          : 'h-[72px] bg-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full">
        <div className="flex items-center justify-between h-full">
          {/* Logo */}
          <a 
            href="#" 
            className={`font-display font-bold text-white tracking-wide transition-all duration-300 ${
              isScrolled ? 'text-lg' : 'text-xl'
            }`}
          >
            <span className="text-gradient">MOROCCAN NEWS AI</span>
          </a>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="nav-link text-sm text-white/70 hover:text-white transition-colors"
              >
                {link.label}
              </a>
            ))}
          </div>

          {/* Auth Status */}
          <div className="hidden md:block">
            {isPersonalized || interactionCount >= 6 ? (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-ai/10 border border-ai/20 rounded-full">
                <Sparkles className="w-3.5 h-3.5 text-ai" />
                <span className="text-xs text-ai font-medium">Feed personnalisé</span>
              </div>
            ) : (
              <button className="btn-primary text-sm flex items-center gap-2">
                <UserCircle className="w-4 h-4" />
                Se connecter
              </button>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden text-white p-2"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <div 
        className={`md:hidden absolute top-full left-0 right-0 glass border-t border-white/5 transition-all duration-300 ${
          isMobileMenuOpen 
            ? 'opacity-100 translate-y-0' 
            : 'opacity-0 -translate-y-4 pointer-events-none'
        }`}
      >
        <div className="px-4 py-6 space-y-4">
          {navLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="block text-white/70 hover:text-white transition-colors py-2"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              {link.label}
            </a>
          ))}
          <button className="btn-primary text-sm w-full flex items-center justify-center gap-2 mt-4">
            <Sparkles className="w-4 h-4" />
            Accès anticipé
          </button>
        </div>
      </div>
    </nav>
  );
}
