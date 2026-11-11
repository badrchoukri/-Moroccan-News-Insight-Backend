import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react'
import { getToken, setToken, clearToken, setGuest, isGuest, login as apiLogin, register as apiRegister, type User } from '@/services/api'

interface AuthState {
  user: User | null
  token: string | null
  isGuest: boolean
  isLoading: boolean
  isAuthenticated: boolean
}

interface AuthActions {
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  logout: () => void
  continueAsGuest: () => void
}

const AuthContext = createContext<AuthState & AuthActions | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setTokenState] = useState<string | null>(getToken())
  const [isLoading, setIsLoading] = useState(true)

  // Check for existing session on mount
  useEffect(() => {
    const storedToken = getToken()
    if (storedToken) {
      // We have a token - user is considered authenticated
      // In a full implementation, you'd validate the token here
      setTokenState(storedToken)
    }
    setIsLoading(false)
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    setIsLoading(true)
    try {
      const response = await apiLogin(email, password)
      setToken(response.token)
      setTokenState(response.token)
      setUser(response.user)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const register = useCallback(async (name: string, email: string, password: string) => {
    setIsLoading(true)
    try {
      const response = await apiRegister(name, email, password)
      setToken(response.token)
      setTokenState(response.token)
      setUser(response.user)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const logout = useCallback(() => {
    clearToken()
    setTokenState(null)
    setUser(null)
    window.location.reload()
  }, [])

  const continueAsGuest = useCallback(() => {
    setGuest()
    setTokenState(null)
    setUser(null)
  }, [])

  const value: AuthState & AuthActions = {
    user,
    token,
    isGuest: isGuest() || (!token && !isLoading),
    isLoading,
    isAuthenticated: !!token,
    login,
    register,
    logout,
    continueAsGuest,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
