import { useState, useEffect } from 'react'
import { api, SIGNED_OUT } from '../lib/api'
import { AuthContext } from './auth'

const fetchUser = () => api.get('/auth/me').catch(() => null)

export function AuthProvider({ children }) {
  const [userAttrs, setUserAttrs] = useState(null)
  const [checking, setChecking] = useState(true)

  const reload = async () => setUserAttrs(await fetchUser())

  useEffect(() => {
    fetchUser().then(user => {
      setUserAttrs(user)
      setChecking(false)
    })
  }, [])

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
    <AuthContext.Provider value={{ user: userAttrs, userAttrs, checking, signOut, reload }}>
      {children}
    </AuthContext.Provider>
  )
}
