const router = require('express').Router()
const db     = require('../db')
const auth   = require('../middleware/auth')

router.use(auth)

// Get all user data
router.get('/', (req, res) => {
  const row = db.prepare('SELECT data_json FROM app_data WHERE user_id = ?').get(req.userId)
  if (!row) return res.json({ data: null })
  res.json({ data: JSON.parse(row.data_json) })
})

// Save all user data
router.post('/', (req, res) => {
  const { data } = req.body
  if (!data) return res.status(400).json({ error: 'No data provided' })

  db.prepare(`
    INSERT INTO app_data (user_id, data_json, updated_at)
    VALUES (?, ?, datetime('now'))
    ON CONFLICT(user_id) DO UPDATE SET
      data_json  = excluded.data_json,
      updated_at = excluded.updated_at
  `).run(req.userId, JSON.stringify(data))

  res.json({ ok: true, savedAt: new Date().toISOString() })
})

module.exports = router
