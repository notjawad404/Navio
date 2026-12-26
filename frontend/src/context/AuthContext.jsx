import { createContext, useContext, useState, useEffect } from 'react'
import { api, SIGNED_OUT } from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [userAttrs, setUserAttrs] = useState(null)
  const [checking, setChecking] = useState(true)

  const loadUser = async () => {
    try {
      setUserAttrs(await api.get('/auth/me'))
    } catch {
      setUserAttrs(null)
    } finally {
      setChecking(false)
    }
  }

  useEffect(() => { loadUser() }, [])

  useEffect(() => {
    const clearUser = () => setUserAttrs(null)
    window.addEventListener(SIGNED_OUT, clearUser)
    return () => window.removeEventListener(SIGNED_OUT, clearUser)
  }, [])

  const signOut = async () => {
    await api.post('/auth/logout')
    setUserAttrs(null)
  }

  return (
    <AuthContext.Provider value={{ user: userAttrs, userAttrs, checking, signOut, reload: loadUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
