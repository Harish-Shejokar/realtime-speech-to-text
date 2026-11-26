import 'dotenv/config'
import http from 'node:http'
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import express from 'express'
import cors from 'cors'
import transcriptionRoutes from './routes/transcriptions.js'
import { attachTranscribeSocket } from './ws/transcribeSocket.js'

const app = express()
app.use(cors())
app.use(express.json())

app.get('/api/health', (req, res) => res.json({ status: 'ok' }))
app.use('/api/transcriptions', transcriptionRoutes)

app.use('/api', (req, res) => res.status(404).json({ error: 'not found' }))

// In production the backend also serves the built React app (frontend/dist), so there is one URL
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../frontend/dist')
if (fs.existsSync(dist)) {
  app.use(express.static(dist))
  app.get('/{*splat}', (req, res) => res.sendFile(path.join(dist, 'index.html')))
}

// Express 5 forwards errors from async handlers here
app.use((err, req, res, next) => {
  console.error(err)
  res.status(500).json({ error: 'Internal server error' })
})

// WebSocket needs the raw HTTP server, so we create it ourselves and let Express handle normal requests
const server = http.createServer(app)
attachTranscribeSocket(server)

const PORT = process.env.PORT || 5000
server.listen(PORT, () => console.log(`Backend running on http://localhost:${PORT}`))
