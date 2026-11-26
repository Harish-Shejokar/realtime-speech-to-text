import useTranscriber from '../hooks/useTranscriber'

export default function Recorder({ onSaved }) {
  const { status, level, finals, partial, error, start, stop } = useTranscriber({ onSaved })
  const recording = status === 'recording'
  const busy = status === 'connecting' || status === 'finishing'
  const hasText = finals.length > 0 || partial

  const meter = Math.min(100, Math.round(level * 300)) // scale quiet speech up to be visible
  const label = {
    idle: 'Click the mic and start speaking',
    connecting: 'Connecting...',
    recording: 'Listening... click to stop',
    finishing: 'Finishing and saving...',
  }[status]

  return (
    <section className="rounded-xl border border-slate-700 bg-slate-800/50 p-6 text-center">
      <button
        onClick={recording ? stop : start}
        disabled={busy}
        className={`mx-auto flex h-20 w-20 items-center justify-center rounded-full text-3xl text-white transition disabled:opacity-50 ${
          recording ? 'animate-pulse bg-red-600 hover:bg-red-500' : 'bg-indigo-600 hover:bg-indigo-500'
        }`}
        aria-label={recording ? 'Stop recording' : 'Start recording'}
      >
        {recording ? '■' : '🎤'}
      </button>
      <p className="mt-3 text-slate-300">{label}</p>

      <div className="mx-auto mt-4 h-2 w-64 overflow-hidden rounded-full bg-slate-700">
        <div className="h-full bg-green-500 transition-all duration-75" style={{ width: `${meter}%` }} />
      </div>

      {hasText && (
        <p className="mt-5 min-h-12 rounded-lg bg-slate-900 p-4 text-left text-lg leading-relaxed text-white">
          {finals.join(' ')}
          {finals.length > 0 && partial && ' '}
          <span className="text-slate-400">{partial}</span>
        </p>
      )}
      {error && <p className="mt-3 text-red-400">{error}</p>}
    </section>
  )
}
