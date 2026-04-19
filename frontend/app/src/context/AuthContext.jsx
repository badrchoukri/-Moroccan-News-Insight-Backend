/**
 * AuthContext — Silent guest authentication.
 *
 * On first visit:
 *  1. Generates a UUID (clientId) and a cryptographically random password.
 *  2. Silently registers with /auth/register → receives JWT.
 *  3. Stores { token, clientId, guestPass } in localStorage.
 *
 * On subsequent visits:
 *  1. Reads from localStorage.
 *  2. If token looks expired, silently re-logs in.
 *
 * Security notes:
 *  - Password is 48 hex chars from crypto.getRandomValues — not guessable.
 *  - Token is stored in localStorage (XSS risk accepted for this app scope).
 *  - No special server-side guest logic — backend treats it as a normal account.
 */

import { createContext, useContext, useEffect, useState } from 'react';

const SESSION_KEY = 'newsai_session';
const API_BASE = '/api/v1';

// ── Helpers ──────────────────────────────────────────────────────────────────

function generateGuestCredentials() {
  const clientId = crypto.randomUUID();
  // 24 random bytes → 48 hex char password
  const randBytes = crypto.getRandomValues(new Uint8Array(24));
  const guestPass = Array.from(randBytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  return { clientId, guestPass };
}

function loadSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveSession(data) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(data));
}

function isTokenExpired(token) {
  try {
    // JWT payload is the middle base64 segment
    const payload = JSON.parse(atob(token.split('.')[1]));
    // exp is in seconds; subtract 60s buffer
    return Date.now() / 1000 > payload.exp - 60;
  } catch {
    return true; // treat as expired if we can't parse
  }
}

async function registerGuest(clientId, guestPass) {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: `guest_${clientId}@anon.local`,
      password: guestPass,
    }),
  });
  if (!res.ok) throw new Error(`Guest registration failed: ${res.status}`);
  const data = await res.json();
  return data.access_token;
}

async function loginGuest(clientId, guestPass) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: `guest_${clientId}@anon.local`,
      password: guestPass,
    }),
  });
  if (!res.ok) throw new Error(`Guest re-auth failed: ${res.status}`);
  const data = await res.json();
  return data.access_token;
}

// ── Context ───────────────────────────────────────────────────────────────────

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [isGuest, setIsGuest] = useState(true);
  const [authReady, setAuthReady] = useState(false);
  // Interaction count drives cold-start UI state (persisted across sessions)
  const [interactionCount, setInteractionCount] = useState(() => {
    return parseInt(localStorage.getItem('newsai_interactions') || '0', 10);
  });

  useEffect(() => {
    async function bootstrap() {
      try {
        let session = loadSession();

        if (!session) {
          // First ever visit — generate credentials and register
          const { clientId, guestPass } = generateGuestCredentials();
          const newToken = await registerGuest(clientId, guestPass);
          session = { token: newToken, clientId, guestPass };
          saveSession(session);
        } else if (isTokenExpired(session.token)) {
          // Token expired — silently re-login
          const refreshed = await loginGuest(session.clientId, session.guestPass);
          session = { ...session, token: refreshed };
          saveSession(session);
        }

        setToken(session.token);
        setIsGuest(true);
      } catch (err) {
        console.error('[AuthContext] bootstrap failed:', err);
        // App still works, just unauthenticated (chronological feed still available)
      } finally {
        setAuthReady(true);
      }
    }

    bootstrap();
  }, []);

  /**
   * Increment interaction count (called by telemetry hooks on click/read).
   * Persisted to localStorage so cold-start state survives refresh.
   */
  function incrementInteraction() {
    setInteractionCount(prev => {
      const next = prev + 1;
      localStorage.setItem('newsai_interactions', String(next));
      return next;
    });
  }

  /**
   * Derive a user-friendly cold-start label from interaction count.
   */
  function getColdStartLabel(mode) {
    if (mode === 'personalized' || interactionCount >= 6) {
      return { label: '✦ Personnalisé pour vous', isPersonalized: true };
    }
    if (interactionCount >= 3) {
      return { label: 'Profil en construction…', isPersonalized: false };
    }
    if (interactionCount >= 1) {
      return { label: 'On apprend à vous connaître…', isPersonalized: false };
    }
    return { label: 'Découvrez les actualités', isPersonalized: false };
  }

  const value = {
    token,
    isGuest,
    authReady,
    interactionCount,
    incrementInteraction,
    getColdStartLabel,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>');
  return ctx;
}
