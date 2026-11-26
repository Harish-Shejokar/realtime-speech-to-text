import { useEffect, useState } from 'react'
import {
  listTranscriptions,
  createTranscription,
  updateTranscription,
  deleteTranscription,
} from './api'
import TranscriptionForm from './components/TranscriptionForm'
import TranscriptionItem from './components/TranscriptionItem'
import Recorder from './components/Recorder'

export default function App() {
  const [items, setItems] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const PAGE = 10
  const [hasMore, setHasMore] = useState(false)

  // Reload from the top; if `count` is given, keep that many rows visible (after edit/delete)
  async function load(q = search, count = PAGE) {
    try {
      const rows = await listTranscriptions(q, 0, count)
      setItems(rows)
      setHasMore(rows.length === count)
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function loadMore() {
    try {
      const rows = await listTranscriptions(search, items.length, PAGE)
      setItems((prev) => [...prev, ...rows])
      setHasMore(rows.length === PAGE)
    } catch (err) {
      setError(err.message)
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
    await load(search, Math.max(items.length, PAGE))
  }
  const handleDelete = async (id) => {
    await deleteTranscription(id)
    await load(search, Math.max(items.length, PAGE))
  }

  return (
    <div className="min-h-screen bg-slate-900 px-4 py-10">
      <div className="mx-auto max-w-2xl space-y-8">
        <h1 className="text-3xl font-bold text-white">Speech to Text 🎤</h1>

        <Recorder onSaved={() => load()} />

        <section className="rounded-xl border border-slate-700 bg-slate-800/50 p-4">
          <h2 className="mb-3 font-semibold text-slate-200">New transcription</h2>
          <TranscriptionForm submitLabel="Save" onSubmit={handleCreate} />
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-semibold text-slate-200">History</h2>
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
          {hasMore && (
            <button onClick={loadMore} className="w-full rounded-lg border border-slate-600 py-2 text-slate-300 hover:bg-slate-800">
              Load more
            </button>
          )}
        </section>
      </div>
    </div>
  )
}
