import { Link } from 'react-router-dom'

export function LegalLinks() {
  return (
    <nav aria-label="Legal" className="flex gap-5 text-sm text-gray-500">
      <Link to="/privacy" className="hover:text-gray-900">Privacy</Link>
      <Link to="/terms" className="hover:text-gray-900">Terms</Link>
    </nav>
  )
}

export default function Footer() {
  return (
    <footer className="border-t border-gray-200 py-5 print:hidden">
      <div className="page-container flex justify-center sm:justify-end">
        <LegalLinks />
      </div>
    </footer>
  )
}
