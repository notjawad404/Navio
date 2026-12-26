import { useState } from 'react'
import { useAuth } from '../context/auth'
import { api } from '../lib/api'

function saveFile(data, filename) {
  const url  = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
  const link = Object.assign(document.createElement('a'), { href: url, download: filename })
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function AccountData() {
  const { userAttrs, reload } = useAuth()
  const [downloading, setDownloading] = useState(false)
  const [confirming, setConfirming]   = useState(false)
  const [answer, setAnswer]           = useState('')
  const [deleting, setDeleting]       = useState(false)
  const [error, setError]             = useState('')

  const field = userAttrs?.hasPassword ? 'password' : 'email'

  const download = async () => {
    setError('')
    setDownloading(true)
    try {
      saveFile(await api.get('/account/export'), 'navio-data.json')
    } catch (err) {
      setError(err.message)
    } finally {
      setDownloading(false)
    }
  }

  const cancel = () => {
    setConfirming(false)
    setAnswer('')
    setError('')
  }

  const deleteAccount = async (e) => {
    e.preventDefault()
    setError('')
    setDeleting(true)
    try {
      await api.delete('/account', { [field]: answer })
      await reload()
    } catch (err) {
      setError(err.message)
      setDeleting(false)
    }
  }

  return (
    <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-5">
      <h2 className="text-lg font-semibold text-gray-800">Your Data</h2>

      <div className="space-y-3">
        <p className="text-sm text-gray-500">
          Download your profile, trips, places and reviews as a JSON file.
        </p>
        <button
          type="button"
          onClick={download}
          disabled={downloading}
          className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {downloading ? 'Preparing…' : 'Download my data'}
        </button>
      </div>

      <div className="space-y-3 border-t border-gray-100 pt-5">
        <p className="text-sm text-gray-500">
          Deleting your account permanently removes your profile, trips and reviews, and turns off your shared links. This can't be undone.
        </p>

        {confirming ? (
          <form onSubmit={deleteAccount} className="space-y-3">
            <label className="block space-y-1">
              <span className="block text-sm font-medium text-gray-700">Enter your {field} to confirm</span>
              <input
                type={field}
                value={answer}
                onChange={e => setAnswer(e.target.value)}
                autoComplete={field === 'password' ? 'current-password' : 'email'}
                autoFocus
                required
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-red-500 focus:ring-2 focus:ring-red-200"
              />
            </label>
            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={!answer || deleting}
                className="rounded-lg bg-red-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {deleting ? 'Deleting…' : 'Delete my account'}
              </button>
              <button
                type="button"
                onClick={cancel}
                disabled={deleting}
                className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="rounded-lg border border-red-200 px-5 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
          >
            Delete account
          </button>
        )}
      </div>

      {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
    </section>
  )
}
