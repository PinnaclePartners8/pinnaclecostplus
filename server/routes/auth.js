const router  = require('express').Router()
const bcrypt  = require('bcryptjs')
const jwt     = require('jsonwebtoken')
const db      = require('../db')

const sign = (userId) =>
  jwt.sign({ userId }, process.env.JWT_SECRET || 'pinnacle-secret', { expiresIn: '30d' })

router.post('/register', (req, res) => {
  const { email, password } = req.body
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' })
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' })
  try {
    const hash = bcrypt.hashSync(password, 10)
    const info = db.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)').run(email.toLowerCase().trim(), hash)
    res.json({ token: sign(info.lastInsertRowid), email: email.toLowerCase().trim() })
  } catch {
    res.status(409).json({ error: 'Email already registered' })
  }
})

router.post('/login', (req, res) => {
  const { email, password } = req.body
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' })
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase().trim())
  if (!user || !bcrypt.compareSync(password, user.password_hash))
    return res.status(401).json({ error: 'Invalid email or password' })
  res.json({ token: sign(user.id), email: user.email })
})

router.get('/verify', require('../middleware/auth'), (req, res) => {
  const user = db.prepare('SELECT id, email FROM users WHERE id = ?').get(req.userId)
  if (!user) return res.status(401).json({ error: 'User not found' })
  res.json({ userId: user.id, email: user.email })
})

module.exports = router