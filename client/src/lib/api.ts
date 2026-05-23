// In dev: uses VITE_API_URL from .env (http://localhost:3001)
// In production: empty string = relative URLs, same server handles everything
const BASE = import.meta.env.VITE_API_URL ?? ''

function token() { return localStorage.getItem('pcp_token') }

async function req(path: string, opts: RequestInit = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(token() ? { Authorization: `Bearer ${token()}` } : {}),
      ...(opts.headers ?? {}),
    },
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.error || `Request failed: ${res.status}`)
  }
  return res.json()
}

export async function apiLogin(email: string, password: string)   { return req('/api/auth/login',    { method: 'POST', body: JSON.stringify({ email, password }) }) }
export async function apiRegister(email: string, password: string) { return req('/api/auth/register', { method: 'POST', body: JSON.stringify({ email, password }) }) }
export async function apiVerify()                                   { return req('/api/auth/verify') }
export async function apiLoadData()                                 { return req('/api/data') }
export async function apiSaveData(data: any)                        { return req('/api/data', { method: 'POST', body: JSON.stringify({ data }) }) }
