const BASE_URL = import.meta.env.VITE_API_URL ?? '/api'

export const googleLoginUrl = `${BASE_URL}/auth/google`

export const SIGNED_OUT = 'navio:signed-out'

async function request(method, path, body) {
  const isForm = body instanceof FormData

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    credentials: 'include',
    // Lets a delete finish when it is sent as the tab closes
    keepalive: method === 'DELETE',
    ...(body !== undefined && !isForm && { headers: { 'Content-Type': 'application/json' } }),
    ...(body !== undefined && { body: isForm ? body : JSON.stringify(body) }),
  })

  if (!res.ok) {
    // On sign-in, 401 only means a wrong password
    if (res.status === 401 && path !== '/auth/login') window.dispatchEvent(new Event(SIGNED_OUT))

    const error = await res.json().catch(() => ({ message: res.statusText }))
    // Validation errors come back as a list of messages
    const message = Array.isArray(error.message) ? error.message.join('. ') : error.message
    throw Object.assign(new Error(message || `Request failed with status ${res.status}`), {
      status: res.status,
      code: error.code,
    })
  }

  const text = await res.text()
  return text ? JSON.parse(text) : null
}

export const api = {
  get:    (path)        => request('GET',    path),
  post:   (path, body)  => request('POST',   path, body),
  put:    (path, body)  => request('PUT',    path, body),
  patch:  (path, body)  => request('PATCH',  path, body),
  delete: (path, body)  => request('DELETE', path, body),
}
