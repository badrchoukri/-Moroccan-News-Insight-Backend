import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import { AuthProvider } from '@/context/AuthContext'

// Lazy-load every page — each is its own JS chunk, loaded only on navigation
const Home     = lazy(() => import('@/pages/Home').then(m => ({ default: m.Home })))
const Login    = lazy(() => import('@/pages/Login').then(m => ({ default: m.Login })))
const Register = lazy(() => import('@/pages/Register').then(m => ({ default: m.Register })))
const Stats    = lazy(() => import('@/pages/Stats').then(m => ({ default: m.Stats })))

function PageLoader() {
  return (
    <div className="min-h-screen bg-parchment flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-terracotta border-t-transparent animate-spin" />
        <span className="text-xs text-text-tertiary">Chargement…</span>
      </div>
    </div>
  )
}

function App() {
  return (
    <AuthProvider>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/"         element={<Home />} />
          <Route path="/login"    element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/stats"    element={<Stats />} />
          <Route path="*"         element={<Home />} />
        </Routes>
      </Suspense>
    </AuthProvider>
  )
}

export default App

