import { useCallback, useRef, useState } from 'react'

const MAX_RECORDING_MS = 9.5 * 60 * 1000 // Gemini live sessions end at 10 minutes
import useMicrophone from './useMicrophone'

// In dev the Vite proxy forwards /ws to the backend. In production set VITE_WS_URL (e.g. wss://my-api.onrender.com)
function wsUrl() {
  const base = import.meta.env.VITE_WS_URL || `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`
  return `${base}/ws/transcribe`
}

// Mic -> WebSocket -> live text.
// status: 'idle' | 'connecting' | 'recording' | 'finishing'
export default function useTranscriber({ onSaved } = {}) {
  const [status, setStatus] = useState('idle')
  const [finals, setFinals] = useState([]) // finished segments
  const [partial, setPartial] = useState('') // the segment still being spoken
  const [error, setError] = useState('')
  const wsRef = useRef(null)
  const limitTimer = useRef(null)
  const onSavedRef = useRef(onSaved)
  onSavedRef.current = onSaved

  const mic = useMicrophone({
    onChunk: (buffer) => {
      const ws = wsRef.current
      if (ws?.readyState === WebSocket.OPEN) ws.send(buffer)
    },
  })

  const start = useCallback(() => {
    setError('')
    setFinals([])
    setPartial('')
    setStatus('connecting')

    const ws = new WebSocket(wsUrl())
    ws.binaryType = 'arraybuffer'
    wsRef.current = ws

    ws.onopen = () => ws.send(JSON.stringify({ type: 'start' }))

    ws.onmessage = async (e) => {
      const msg = JSON.parse(e.data)
      if (msg.type === 'ready') {
        await mic.start() // only open the mic once the server (and Gemini) are ready
        setStatus('recording')
        limitTimer.current = setTimeout(() => stopRef.current?.(), MAX_RECORDING_MS)
      } else if (msg.type === 'partial') {
        setPartial(msg.text)
      } else if (msg.type === 'final') {
        setFinals((f) => [...f, msg.text])
        setPartial('')
      } else if (msg.type === 'stopped') {
        setPartial('')
        if (msg.saved) onSavedRef.current?.(msg.saved)
        ws.close()
      } else if (msg.type === 'error') {
        setError(msg.message)
        mic.stop()
        ws.close()
      }
    }

    ws.onerror = () => setError('Cannot reach the server')
    ws.onclose = () => {
      clearTimeout(limitTimer.current)
      mic.stop() // if the socket dies mid-recording, release the mic too
      wsRef.current = null
      setStatus('idle')
    }
  }, [mic])

  const stop = useCallback(() => {
    clearTimeout(limitTimer.current)
    mic.stop()
    const ws = wsRef.current
    if (ws?.readyState === WebSocket.OPEN) {
      setStatus('finishing') // server is collecting Gemini's last words and saving
      ws.send(JSON.stringify({ type: 'stop' }))
      setTimeout(() => ws.close(), 10000) // safety net if the reply never comes
    } else {
      ws?.close()
    }
  }, [mic])

  const stopRef = useRef(stop)
  stopRef.current = stop

  return { status, level: mic.level, finals, partial, error: error || mic.error, start, stop }
}
