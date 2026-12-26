import { useState } from 'react'
import SignUp from './SignUp'
import ConfirmSignUp from './ConfirmSignUp'
import SignIn from './SignIn'
import ForgotPassword from './ForgotPassword'
import ResetCode from './ResetCode'
import NewPassword from './NewPassword'
import Logo, { LogoMark } from '../Logo'
import { googleLoginUrl } from '../../lib/api'

const DESTINATIONS = [
  { emoji: '🗼', name: 'Paris',      tilt: '-rotate-2' },
  { emoji: '🗻', name: 'Kyoto',      tilt: 'rotate-1'  },
  { emoji: '🏛️',  name: 'Rome',       tilt: 'rotate-0'  },
  { emoji: '🌊', name: 'Santorini',  tilt: 'rotate-2'  },
  { emoji: '🏝️',  name: 'Bali',       tilt: '-rotate-1' },
  { emoji: '🕌', name: 'Istanbul',   tilt: 'rotate-1'  },
  { emoji: '🌸', name: 'Tokyo',      tilt: '-rotate-2' },
  { emoji: '🗽', name: 'New York',   tilt: 'rotate-2'  },
  { emoji: '🏔️',  name: 'Swiss Alps', tilt: '-rotate-1' },
]

function BrandingPanel() {
  return (
    <div className="hidden lg:flex lg:w-5/12 xl:w-1/2 shrink-0 flex-col items-center justify-center bg-linear-to-br from-indigo-600 via-indigo-700 to-violet-700 px-12 py-16 text-white relative overflow-hidden">
      {/* Decorative blobs */}
      <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-white/5" />
      <div className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-violet-500/20" />
      <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-96 w-96 rounded-full bg-indigo-500/10 blur-3xl" />

      <div className="relative z-10 flex flex-col items-center text-center max-w-xs w-full">
        {/* Logo */}
        <LogoMark size={52} inverted className="mb-4" />
        <div className="mb-8 font-display text-4xl font-bold tracking-tight">Navio</div>

        {/* Tagline */}
        <h2 className="mb-3 text-2xl font-bold leading-snug">
          Your AI travel companion
        </h2>
        <p className="mb-10 text-sm leading-relaxed text-indigo-200">
          Tell us where you want to go —<br />we'll plan every detail.
        </p>

        {/* Destination tags mosaic */}
        <div className="flex flex-wrap justify-center gap-2">
          {DESTINATIONS.map(({ emoji, name, tilt }) => (
            <span
              key={name}
              className={`inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs text-white backdrop-blur-sm ${tilt}`}
            >
              {emoji} {name}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

function GoogleIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" />
    </svg>
  )
}

function LegalNotice() {
  const linkProps = { target: '_blank', rel: 'noreferrer', className: 'underline hover:text-gray-600' }
  return (
    <p className="mt-6 text-center text-xs text-gray-400">
      By creating an account, you agree to the <a href="/terms" {...linkProps}>Terms of use</a> and
      confirm you've read the <a href="/privacy" {...linkProps}>Privacy policy</a>.
    </p>
  )
}

function GoogleButton() {
  return (
    <>
      <a
        href={googleLoginUrl}
        className="flex w-full items-center justify-center gap-3 rounded-xl border border-gray-200 bg-white py-3 text-sm font-semibold text-gray-700 shadow-sm transition-all hover:bg-gray-50 hover:shadow-md active:scale-[0.98]"
      >
        <GoogleIcon />
        Continue with Google
      </a>
      <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-wide text-gray-500">
        <span className="h-px flex-1 bg-gray-200" />
        or with email
        <span className="h-px flex-1 bg-gray-200" />
      </div>
    </>
  )
}

// Screens: 'signin' | 'signup' | 'confirm' | 'forgot' | 'reset-code' | 'new-password'
export default function AuthFlow({ onAuthenticated, initialScreen = 'signin', onBack }) {
  const [screen, setScreen] = useState(initialScreen)
  const [pendingEmail, setPendingEmail] = useState('')
  const [pendingPassword, setPendingPassword] = useState('')
  const [pendingResetCode, setPendingResetCode] = useState('')
  const startConfirm = (email, password) => {
    setPendingEmail(email)
    setPendingPassword(password)
    setScreen('confirm')
  }

  const googleFailed = new URLSearchParams(window.location.search).has('authError')

  return (
    <div className="flex min-h-screen bg-gray-50">

      {/* ── Left: form panel ── */}
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-12 sm:px-8 lg:px-16">
        <div className="w-full max-w-sm">

          {/* Logo + back */}
          <div className="mb-7 flex items-center justify-between">
            <Logo />
            {onBack && (
              <button
                onClick={onBack}
                className="flex items-center gap-1 text-sm text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
                </svg>
                Back
              </button>
            )}
          </div>

          {/* Card */}
          <div className="rounded-2xl border border-gray-100 bg-white px-8 py-8 shadow-lg">

            {googleFailed && screen === 'signin' && (
              <div role="alert" className="mb-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
                Google sign-in was cancelled or failed. Please try again.
              </div>
            )}

            {(screen === 'signin' || screen === 'signup') && <GoogleButton />}

            {screen === 'signin' && (
              <>
                <SignIn
                  onSuccess={onAuthenticated}
                  onForgotPassword={() => setScreen('forgot')}
                  onUnconfirmed={startConfirm}
                />
                <p className="mt-6 text-center text-sm text-gray-500">
                  No account?{' '}
                  <button type="button" className="font-medium text-indigo-600 hover:underline" onClick={() => setScreen('signup')}>
                    Sign up
                  </button>
                </p>
              </>
            )}

            {screen === 'signup' && (
              <>
                <SignUp
                  onSuccess={startConfirm}
                  initialEmail={pendingEmail}
                />
                <p className="mt-6 text-center text-sm text-gray-500">
                  Already have an account?{' '}
                  <button type="button" className="font-medium text-indigo-600 hover:underline" onClick={() => setScreen('signin')}>
                    Sign in
                  </button>
                </p>
              </>
            )}

            {(screen === 'signin' || screen === 'signup') && <LegalNotice />}

            {screen === 'confirm' && (
              <ConfirmSignUp
                email={pendingEmail}
                password={pendingPassword}
                onSuccess={() => { setPendingPassword(''); setScreen('signin') }}
                onChangeEmail={() => setScreen('signup')}
              />
            )}

            {screen === 'forgot' && (
              <ForgotPassword
                onCodeSent={(email) => { setPendingEmail(email); setScreen('reset-code') }}
                onBack={() => setScreen('signin')}
              />
            )}

            {screen === 'reset-code' && (
              <ResetCode
                email={pendingEmail}
                onVerified={(code) => { setPendingResetCode(code); setScreen('new-password') }}
                onChangeEmail={() => setScreen('forgot')}
              />
            )}

            {screen === 'new-password' && (
              <NewPassword
                email={pendingEmail}
                code={pendingResetCode}
                onReenterCode={() => setScreen('reset-code')}
                onSuccess={() => setScreen('signin')}
              />
            )}
          </div>
        </div>
      </div>

      {/* ── Right: branding panel ── */}
      <BrandingPanel />
    </div>
  )
}
