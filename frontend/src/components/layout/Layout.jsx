import { Outlet } from 'react-router-dom'
import Footer from './Footer'
import Header from './Header'

export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <Header />
      <main className="page-container flex-1 py-(--page-padding-block)">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
