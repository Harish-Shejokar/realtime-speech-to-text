import { Router } from 'express'
import { pool } from '../db.js'

const router = Router()

// CREATE
router.post('/', async (req, res) => {
  const { text, language = 'hi-en', duration = 0 } = req.body
  if (!text || !text.trim()) return res.status(400).json({ error: 'text is required' })
  const [result] = await pool.query(
    'INSERT INTO transcriptions (text, language, duration) VALUES (?, ?, ?)',
    [text.trim(), language, duration]
  )
  const [rows] = await pool.query('SELECT * FROM transcriptions WHERE id = ?', [result.insertId])
  res.status(201).json(rows[0])
})

// READ all (newest first). Optional: ?search=text &limit=10 &offset=0
router.get('/', async (req, res) => {
  const search = req.query.search || ''
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 100, 1), 100)
  const offset = Math.max(parseInt(req.query.offset) || 0, 0)
  const [rows] = await pool.query(
    'SELECT * FROM transcriptions WHERE text LIKE ? ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?',
    [`%${search}%`, limit, offset]
  )
  res.json(rows)
})

// READ one
router.get('/:id', async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM transcriptions WHERE id = ?', [req.params.id])
  if (!rows.length) return res.status(404).json({ error: 'not found' })
  res.json(rows[0])
})

// UPDATE
router.put('/:id', async (req, res) => {
  const { text, language } = req.body
  if (!text || !text.trim()) return res.status(400).json({ error: 'text is required' })
  const [result] = await pool.query(
    'UPDATE transcriptions SET text = ?, language = COALESCE(?, language) WHERE id = ?',
    [text.trim(), language ?? null, req.params.id]
  )
  if (!result.affectedRows) return res.status(404).json({ error: 'not found' })
  const [rows] = await pool.query('SELECT * FROM transcriptions WHERE id = ?', [req.params.id])
  res.json(rows[0])
})

// DELETE
router.delete('/:id', async (req, res) => {
  const [result] = await pool.query('DELETE FROM transcriptions WHERE id = ?', [req.params.id])
  if (!result.affectedRows) return res.status(404).json({ error: 'not found' })
  res.status(204).end()
})

export default router
