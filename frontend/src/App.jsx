import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from './context/auth'
import { AuthProvider } from './context/AuthContext'
import LandingPage from './pages/LandingPage'
import AuthFlow from './components/auth/AuthFlow'
import Layout from './components/layout/Layout'
import PublicLayout from './components/layout/PublicLayout'
import HomePage from './pages/HomePage'
import PlanPage from './pages/PlanPage'
import TripsPage from './pages/TripsPage'
import TripDetailPage from './pages/TripDetailPage'
import ProfilePage from './pages/ProfilePage'
import PrivacyPage from './pages/PrivacyPage'
import TermsPage from './pages/TermsPage'
import SharedTripPage from './pages/SharedTripPage'

// Google sign-in comes back to "/", so the page to return to is kept here
const RETURN_KEY = 'navio:returnTo'

function ProtectedRoutes() {
  const { user, checking, reload } = useAuth()
  // null | 'signin' | 'signup'
  const [authView, setAuthView] = useState(() =>
    new URLSearchParams(window.location.search).has('authError') ? 'signin' : null
  )

  const { pathname } = useLocation()
  const navigate     = useNavigate()

  useEffect(() => {
    if (!user) return
    const returnTo = sessionStorage.getItem(RETURN_KEY)
    if (!returnTo) return
    sessionStorage.removeItem(RETURN_KEY)
    navigate(returnTo, { replace: true })
  }, [user, navigate])

  const signInAndReturn = () => {
    sessionStorage.setItem(RETURN_KEY, pathname)
    setAuthView('signin')
  }

  const leaveAuth = () => {
    sessionStorage.removeItem(RETURN_KEY)
    setAuthView(null)
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-sm text-gray-400">Loading…</p>
      </div>
    )
  }

  if (!user) {
    if (authView) {
      return (
        <AuthFlow
          onAuthenticated={reload}
          initialScreen={authView}
          onBack={leaveAuth}
        />
      )
    }
    return (
      <Routes>
        <Route element={<PublicLayout onSignIn={signInAndReturn} />}>
          <Route path="/share/:token" element={<SharedTripPage onSignIn={signInAndReturn} />} />
          <Route path="/privacy"      element={<PrivacyPage />} />
          <Route path="/terms"        element={<TermsPage />} />
        </Route>
        <Route
          path="*"
          element={
            <LandingPage
              onGetStarted={() => setAuthView('signup')}
              onSignIn={() => setAuthView('signin')}
            />
          }
        />
      </Routes>
    )
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/"               element={<HomePage />} />
        <Route path="/plan"           element={<PlanPage />} />
        <Route path="/trips"          element={<TripsPage />} />
        <Route path="/trips/:tripId"  element={<TripDetailPage />} />
        <Route path="/profile"        element={<ProfilePage />} />
        <Route path="/share/:token"   element={<SharedTripPage />} />
        <Route path="/privacy"        element={<PrivacyPage />} />
        <Route path="/terms"          element={<TermsPage />} />
        <Route path="*"               element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ProtectedRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
