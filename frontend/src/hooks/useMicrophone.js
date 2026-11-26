import { useCallback, useEffect, useRef, useState } from 'react'

// Captures the mic and calls onChunk(ArrayBuffer) with 16 kHz PCM16 audio every ~100 ms.
export default function useMicrophone({ onChunk } = {}) {
  const [isRecording, setIsRecording] = useState(false)
  const [level, setLevel] = useState(0)
  const [error, setError] = useState('')

  const refs = useRef({}) // stream, audioContext, node
  const onChunkRef = useRef(onChunk)
  onChunkRef.current = onChunk // always call the latest callback

  const stop = useCallback(() => {
    const { stream, audioContext, node } = refs.current
    node?.disconnect()
    stream?.getTracks().forEach((t) => t.stop()) // turns off the mic light
    audioContext?.close()
    refs.current = {}
    setIsRecording(false)
    setLevel(0)
  }, [])

  const start = useCallback(async () => {
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
      })
      const audioContext = new AudioContext()
      await audioContext.audioWorklet.addModule('/pcm-processor.js')

      const source = audioContext.createMediaStreamSource(stream)
      const node = new AudioWorkletNode(audioContext, 'pcm-processor')
      node.port.onmessage = (e) => {
        if (e.data.type === 'level') setLevel(e.data.value)
        else if (e.data.type === 'pcm') onChunkRef.current?.(e.data.buffer)
      }

      // Some browsers only run a worklet that is connected to the output; a muted gain keeps it silent.
      const mute = audioContext.createGain()
      mute.gain.value = 0
      source.connect(node).connect(mute).connect(audioContext.destination)

      refs.current = { stream, audioContext, node }
      setIsRecording(true)
    } catch (err) {
      setError(
        err.name === 'NotAllowedError'
          ? 'Microphone permission denied. Allow it in the browser address bar.'
          : err.message
      )
      stop()
    }
  }, [stop])

  useEffect(() => stop, [stop]) // release the mic if the component unmounts

  return { isRecording, level, error, start, stop }
}
