import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { MoroccanStar } from '@/components/MoroccanStar'
import { DustParticles } from '@/components/DustParticles'

type PasswordStrength = 'weak' | 'medium' | 'strong' | ''

function getPasswordStrength(password: string): PasswordStrength {
  if (!password) return ''
  if (password.length < 6) return 'weak'
  if (password.length < 10 || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) return 'medium'
  return 'strong'
}

export function Register() {
  const navigate = useNavigate()
  const { register } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const strength = getPasswordStrength(password)

  const validate = () => {
    const errors: Record<string, string> = {}
    if (!name.trim()) errors.name = 'Ce champ est requis'
    if (!email.trim()) {
      errors.email = 'Ce champ est requis'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = "Format d'email invalide"
    }
    if (!password) {
      errors.password = 'Ce champ est requis'
    } else if (password.length < 6) {
      errors.password = 'Minimum 6 caracteres'
    }
    if (password !== confirmPassword) {
      errors.confirmPassword = 'Les mots de passe ne correspondent pas'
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
      await register(name, email, password)
      navigate('/')
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur d'inscription"
      if (message.includes('email') && message.includes('exists')) {
        setError('Cet email est deja utilise')
      } else if (message.includes('network') || message.includes('fetch')) {
        setError('Erreur de connexion. Verifiez votre connexion internet.')
      } else {
        setError(message)
      }
    } finally {
      setIsSubmitting(false)
    }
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
            <h1 className="font-serif text-[28px] text-text-primary mb-2">Creer un compte</h1>
            <p className="text-sm text-text-secondary">
              Personnalisez votre experience Aji News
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
                Nom complet
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: '' }))
                }}
                placeholder="Votre nom"
                className={`w-full h-10 px-4 bg-surface-muted rounded-button text-sm text-text-primary placeholder:text-text-tertiary border focus:border-terracotta focus:bg-white focus:outline-none transition-all ${
                  fieldErrors.name ? 'border-terracotta' : 'border-transparent'
                }`}
              />
              {fieldErrors.name && (
                <span className="text-xs text-terracotta mt-1">{fieldErrors.name}</span>
              )}
            </div>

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
                  placeholder="Minimum 6 caracteres"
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
              {/* Strength indicator */}
              {strength && (
                <div className="flex gap-1 mt-2">
                  {['weak', 'medium', 'strong'].map((level) => (
                    <div
                      key={level}
                      className={`h-1 flex-1 rounded-full transition-colors ${
                        (strength === 'weak' && level === 'weak') ||
                        (strength === 'medium' && (level === 'weak' || level === 'medium')) ||
                        strength === 'strong'
                          ? level === 'weak'
                            ? 'bg-terracotta'
                            : level === 'medium'
                            ? 'bg-gold'
                            : 'bg-olive'
                          : 'bg-surface-muted'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1.5">
                Confirmer le mot de passe
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value)
                  if (fieldErrors.confirmPassword) setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }))
                }}
                placeholder="Repeter le mot de passe"
                className={`w-full h-10 px-4 bg-surface-muted rounded-button text-sm text-text-primary placeholder:text-text-tertiary border focus:border-terracotta focus:bg-white focus:outline-none transition-all ${
                  fieldErrors.confirmPassword ? 'border-terracotta' : 'border-transparent'
                }`}
              />
              {fieldErrors.confirmPassword && (
                <span className="text-xs text-terracotta mt-1">{fieldErrors.confirmPassword}</span>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-11 bg-terracotta text-white font-medium rounded-button hover:bg-terracotta-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              {isSubmitting ? 'Inscription...' : "S'inscrire"}
            </button>
          </form>

          {/* Links */}
          <div className="mt-6 text-center">
            <p className="text-sm text-text-tertiary">
              Deja un compte ?{' '}
              <button
                onClick={() => navigate('/login')}
                className="text-terracotta font-medium hover:underline"
              >
                Se connecter
              </button>
            </p>
          </div>

          {/* Terms */}
          <p className="mt-4 text-center text-[11px] text-text-tertiary">
            En vous inscrivant, vous acceptez nos Conditions d'utilisation
          </p>
        </div>
      </div>
    </div>
  )
}
