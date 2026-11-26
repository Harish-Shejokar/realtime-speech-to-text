import { useState } from 'react'
import TranscriptionForm from './TranscriptionForm'

export default function TranscriptionItem({ item, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false)
  const [copied, setCopied] = useState(false)

  async function copy() {
    await navigator.clipboard.writeText(item.text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  if (editing) {
    return (
      <li className="rounded-xl border border-indigo-500 bg-slate-800 p-4">
        <TranscriptionForm
          initialText={item.text}
          submitLabel="Save changes"
          onSubmit={async (text) => {
            await onUpdate(item.id, text)
            setEditing(false)
          }}
          onCancel={() => setEditing(false)}
        />
      </li>
    )
  }

  return (
    <li className="rounded-xl border border-slate-700 bg-slate-800 p-4">
      <p className="whitespace-pre-wrap text-white">{item.text}</p>
      <div className="mt-3 flex items-center justify-between text-sm">
        <span className="text-slate-400">
          {new Date(item.created_at).toLocaleString()}
          {item.duration > 0 && ` · ${item.duration}s`}
        </span>
        <div className="flex gap-3">
          <button onClick={copy} className="text-slate-400 hover:text-slate-200">
            {copied ? 'Copied!' : 'Copy'}
          </button>
          <button onClick={() => setEditing(true)} className="text-indigo-400 hover:text-indigo-300">
            Edit
          </button>
          <button
            onClick={() => window.confirm('Delete this transcription?') && onDelete(item.id)}
            className="text-red-400 hover:text-red-300"
          >
            Delete
          </button>
        </div>
      </div>
    </li>
  )
}
