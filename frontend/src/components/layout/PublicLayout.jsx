import { Link, Outlet } from 'react-router-dom'
import Logo from '../Logo'

export default function PublicLayout({ onSignIn }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-50 border-b border-gray-200 bg-white/90 backdrop-blur-md">
        <div className="page-container flex h-15 items-center justify-between">
          <Link to="/">
            <Logo />
          </Link>
          <button
            type="button"
            onClick={onSignIn}
            className="cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900"
          >
            Sign in
          </button>
        </div>
      </header>
      <main className="page-container py-(--page-padding-block)">
        <Outlet />
      </main>
    </div>
  )
}
