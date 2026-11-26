import WebSocket from 'ws'

const MODEL = process.env.GEMINI_MODEL || 'models/gemini-3.5-transcribe-live'
const url = (key) =>
  `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${key}`

// Opens a live transcription session with Gemini. Resolves once Gemini accepts our setup message.
// Callbacks: onPartial(text), onFinal(text), onTurnComplete(), onClose(), onError(message)
export function openGeminiSession(apiKey, { onPartial, onFinal, onTurnComplete, onClose, onError }) {
  return new Promise((resolve, reject) => {
    const g = new WebSocket(url(apiKey))
    let ready = false

    g.on('open', () => {
      g.send(
        JSON.stringify({
          setup: {
            model: MODEL,
            generationConfig: { responseModalities: ['TEXT'] },
            // empty languageCodes = auto-detect, which also handles Hindi + English mixed speech
            inputAudioTranscription: { languageCodes: [] },
          },
        })
      )
    })

    g.on('message', (raw) => {
      const msg = JSON.parse(raw.toString())
      if (msg.setupComplete) {
        ready = true
        return resolve({
          sendAudio: (buf) =>
            g.readyState === WebSocket.OPEN &&
            g.send(
              JSON.stringify({
                realtimeInput: { audio: { data: buf.toString('base64'), mimeType: 'audio/pcm;rate=16000' } },
              })
            ),
          endStream: () => g.readyState === WebSocket.OPEN && g.send(JSON.stringify({ realtimeInput: { audioStreamEnd: true } })),
          close: () => g.close(),
        })
      }
      const sc = msg.serverContent
      if (!sc) return
      if (sc.interimInputTranscription?.text) onPartial(sc.interimInputTranscription.text)
      if (sc.inputTranscription?.text) onFinal(sc.inputTranscription.text)
      if (sc.turnComplete || sc.generationComplete) onTurnComplete()
    })

    g.on('error', (err) => (ready ? onError(err.message) : reject(err)))
    g.on('close', (code, reason) => {
      if (!ready) reject(new Error(`Gemini closed the connection (${code}) ${reason.toString()}`))
      else onClose()
    })
  })
}
