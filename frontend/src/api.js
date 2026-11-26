// In production set VITE_API_URL to the deployed backend; in dev the Vite proxy handles /api
const BASE = (import.meta.env.VITE_API_URL || '') + '/api/transcriptions'

async function request(url, options) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.error || `Request failed (${res.status})`)
  }
  return res.status === 204 ? null : res.json()
}

export const listTranscriptions = (search = '', offset = 0, limit = 10) =>
  request(`${BASE}?search=${encodeURIComponent(search)}&offset=${offset}&limit=${limit}`)
export const createTranscription = (data) =>
  request(BASE, { method: 'POST', body: JSON.stringify(data) })
export const updateTranscription = (id, data) =>
  request(`${BASE}/${id}`, { method: 'PUT', body: JSON.stringify(data) })
export const deleteTranscription = (id) =>
  request(`${BASE}/${id}`, { method: 'DELETE' })
