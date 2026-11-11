import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { MoroccanStar } from '@/components/MoroccanStar'
import { DustParticles } from '@/components/DustParticles'

export function Login() {
  const navigate = useNavigate()
  const { login, continueAsGuest } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const validate = () => {
    const errors: Record<string, string> = {}
    if (!email.trim()) {
      errors.email = 'Ce champ est requis'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = "Format d'email invalide"
    }
    if (!password) {
      errors.password = 'Ce champ est requis'
    }
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!validate()) return

    setIsSubmitting(true)
    try {
      await login(email, password)
      navigate('/')
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur de connexion"
      if (message.includes('credentials') || message.includes('invalid') || message.includes('incorrect')) {
        setError('Email ou mot de passe incorrect')
      } else if (message.includes('network') || message.includes('fetch')) {
        setError('Erreur de connexion. Verifiez votre connexion internet.')
      } else {
        setError(message)
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleGuest = () => {
    continueAsGuest()
    navigate('/')
  }

  return (
    <div className="min-h-screen bg-parchment relative">
      <DustParticles />

      <div className="relative z-10 min-h-screen flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-[420px] bg-white rounded-card shadow-card p-8 sm:p-10">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-2 mb-4">
              <MoroccanStar size={24} className="text-terracotta" />
              <span className="font-sans text-xl font-bold text-terracotta">Aji</span>
              <span className="font-sans text-xl font-normal text-text-primary">News</span>
            </div>
            <h1 className="font-serif text-[28px] text-text-primary mb-2">Se connecter</h1>
            <p className="text-sm text-text-secondary">
              Accedez a votre fil personnalise
            </p>
          </div>

          {/* Error */}
          {error && (
            <div className="flex items-center gap-2 p-3 mb-5 bg-terracotta/5 border border-terracotta/20 rounded-button">
              <AlertCircle className="w-4 h-4 text-terracotta shrink-0" />
              <span className="text-sm text-terracotta">{error}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1.5">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }))
                }}
                placeholder="votre@email.com"
                className={`w-full h-10 px-4 bg-surface-muted rounded-button text-sm text-text-primary placeholder:text-text-tertiary border focus:border-terracotta focus:bg-white focus:outline-none transition-all ${
                  fieldErrors.email ? 'border-terracotta' : 'border-transparent'
                }`}
              />
              {fieldErrors.email && (
                <span className="text-xs text-terracotta mt-1">{fieldErrors.email}</span>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1.5">
                Mot de passe
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: '' }))
                  }}
                  placeholder="Votre mot de passe"
                  className={`w-full h-10 px-4 pr-10 bg-surface-muted rounded-button text-sm text-text-primary placeholder:text-text-tertiary border focus:border-terracotta focus:bg-white focus:outline-none transition-all ${
                    fieldErrors.password ? 'border-terracotta' : 'border-transparent'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-tertiary hover:text-text-secondary transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {fieldErrors.password && (
                <span className="text-xs text-terracotta mt-1">{fieldErrors.password}</span>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-11 bg-terracotta text-white font-medium rounded-button hover:bg-terracotta-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              {isSubmitting ? 'Connexion...' : 'Se connecter'}
            </button>
          </form>

          {/* Links */}
          <div className="mt-6 text-center">
            <p className="text-sm text-text-tertiary">
              Pas encore de compte ?{' '}
              <button
                onClick={() => navigate('/register')}
                className="text-terracotta font-medium hover:underline"
              >
                S'inscrire
              </button>
            </p>
          </div>

          {/* Guest option */}
          <div className="mt-6 pt-6 border-t border-border-subtle text-center">
            <button
              onClick={handleGuest}
              className="text-xs text-text-tertiary hover:text-text-secondary transition-colors font-medium uppercase tracking-wider"
            >
              Continuer en invite
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
