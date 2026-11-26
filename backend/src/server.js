import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import transcriptionRoutes from './routes/transcriptions.js'

const app = express()
app.use(cors())
app.use(express.json())

app.get('/api/health', (req, res) => res.json({ status: 'ok' }))
app.use('/api/transcriptions', transcriptionRoutes)

// Express 5 forwards errors from async handlers here
app.use((err, req, res, next) => {
  console.error(err)
  res.status(500).json({ error: 'Internal server error' })
})

const PORT = process.env.PORT || 5000
app.listen(PORT, () => console.log(`Backend running on http://localhost:${PORT}`))
