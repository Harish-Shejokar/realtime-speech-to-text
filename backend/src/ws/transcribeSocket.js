import { WebSocketServer } from 'ws'
import { pool } from '../db.js'
import { openGeminiSession } from './geminiSession.js'

const BYTES_PER_SECOND = 16000 * 2 // 16 kHz * 2 bytes (PCM16)
const FINISH_TIMEOUT_MS = 4000 // how long we wait for Gemini's last words after the user clicks stop

// Protocol
//   client -> server : JSON {type:'start'} / {type:'stop'}   |  binary = one PCM16 audio chunk
//   server -> client : {type:'ready'} {type:'partial',text} {type:'final',text}
//                      {type:'stopped', text, saved} {type:'error', message}
export function attachTranscribeSocket(httpServer) {
  const wss = new WebSocketServer({ server: httpServer, path: '/ws/transcribe' })

  wss.on('connection', (ws) => {
    // each connection = one recording session, so its state lives in this closure
    const session = { gemini: null, finals: [], bytes: 0, turnDone: null, stopping: false }
    const send = (obj) => ws.readyState === ws.OPEN && ws.send(JSON.stringify(obj))
    console.log('WS client connected')

    async function start() {
      if (!process.env.GEMINI_API_KEY) return send({ type: 'error', message: 'GEMINI_API_KEY is not set on the server' })
      session.finals = []
      session.bytes = 0
      session.stopping = false
      try {
        session.gemini = await openGeminiSession(process.env.GEMINI_API_KEY, {
          onPartial: (text) => send({ type: 'partial', text }),
          onFinal: (text) => {
            session.finals.push(text)
            send({ type: 'final', text })
          },
          onTurnComplete: () => session.turnDone?.(),
          onClose: () => {
            // Gemini hung up while the user was still talking (e.g. 10 minute session limit)
            if (!session.stopping) send({ type: 'error', message: 'Transcription service disconnected. Please try again.' })
            session.turnDone?.()
          },
          onError: (message) => send({ type: 'error', message }),
        })
        send({ type: 'ready' })
      } catch (err) {
        console.error('Gemini connect failed:', err.message)
        const quota = /429|quota|exhausted/i.test(err.message)
        send({
          type: 'error',
          message: quota
            ? 'Gemini free quota reached. Please wait a bit and try again.'
            : `Could not connect to Gemini: ${err.message}`,
        })
      }
    }

    async function stop() {
      session.stopping = true
      const gemini = session.gemini
      if (gemini) {
        // tell Gemini the audio is over, then wait for its final words (or give up after a timeout)
        await new Promise((resolve) => {
          session.turnDone = resolve
          setTimeout(resolve, FINISH_TIMEOUT_MS)
          gemini.endStream()
        })
        gemini.close()
        session.gemini = null
      }
      const text = session.finals.join(' ').replace(/\s+/g, ' ').trim()
      let saved = null
      if (text) {
        const duration = Math.round(session.bytes / BYTES_PER_SECOND)
        const [result] = await pool.query('INSERT INTO transcriptions (text, language, duration) VALUES (?, ?, ?)', [text, 'hi-en', duration])
        const [rows] = await pool.query('SELECT * FROM transcriptions WHERE id = ?', [result.insertId])
        saved = rows[0]
      }
      send({ type: 'stopped', text, saved })
    }

    ws.on('message', async (data, isBinary) => {
      try {
        if (isBinary) {
          session.bytes += data.length
          return session.gemini?.sendAudio(data)
        }
        const msg = JSON.parse(data.toString())
        if (msg.type === 'start') await start()
        else if (msg.type === 'stop') await stop()
      } catch (err) {
        console.error('WS message error:', err)
        send({ type: 'error', message: 'Server error' })
      }
    })

    ws.on('close', () => {
      session.gemini?.close()
      console.log(`WS client closed (${session.bytes} bytes received)`)
    })
    ws.on('error', (err) => console.error('WS error', err.message))
  })

  return wss
}
