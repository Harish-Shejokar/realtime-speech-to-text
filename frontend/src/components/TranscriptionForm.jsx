import { useState } from 'react'

// Used for both "add" and "edit": pass initialText to edit
export default function TranscriptionForm({ initialText = '', submitLabel, onSubmit, onCancel }) {
  const [text, setText] = useState(initialText)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!text.trim()) return
    setSaving(true)
    try {
      await onSubmit(text)
      setText('')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        placeholder="Type or paste a transcription (Hindi / English)..."
        className="w-full rounded-lg border border-slate-600 bg-slate-800 p-3 text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
      />
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={saving || !text.trim()}
          className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          {saving ? 'Saving...' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="rounded-lg px-4 py-2 text-slate-300 hover:bg-slate-700">
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}
