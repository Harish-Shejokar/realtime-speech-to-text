import { useEffect, useState } from 'react'
import {
  listTranscriptions,
  createTranscription,
  updateTranscription,
  deleteTranscription,
} from './api'
import TranscriptionForm from './components/TranscriptionForm'
import TranscriptionItem from './components/TranscriptionItem'

export default function App() {
  const [items, setItems] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function load(q = search) {
    try {
      setItems(await listTranscriptions(q))
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Reload whenever the search box changes (waits 300ms after typing stops)
  useEffect(() => {
    const t = setTimeout(() => load(search), 300)
    return () => clearTimeout(t)
  }, [search])

  const handleCreate = async (text) => {
    await createTranscription({ text })
    await load()
  }
  const handleUpdate = async (id, text) => {
    await updateTranscription(id, { text })
    await load()
  }
  const handleDelete = async (id) => {
    await deleteTranscription(id)
    await load()
  }

  return (
    <div className="min-h-screen bg-slate-900 px-4 py-10">
      <div className="mx-auto max-w-2xl space-y-8">
        <h1 className="text-3xl font-bold text-white">Speech to Text 🎤</h1>

        <section className="rounded-xl border border-slate-700 bg-slate-800/50 p-4">
          <h2 className="mb-3 font-semibold text-slate-200">New transcription</h2>
          <TranscriptionForm submitLabel="Save" onSubmit={handleCreate} />
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-semibold text-slate-200">History ({items.length})</h2>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search..."
              className="w-48 rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {error && <p className="rounded-lg bg-red-900/40 p-3 text-red-300">{error}</p>}
          {loading ? (
            <p className="text-slate-400">Loading...</p>
          ) : items.length === 0 ? (
            <p className="text-slate-400">No transcriptions yet.</p>
          ) : (
            <ul className="space-y-3">
              {items.map((item) => (
                <TranscriptionItem key={item.id} item={item} onUpdate={handleUpdate} onDelete={handleDelete} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
