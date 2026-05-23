require('dotenv').config({ path: '../.env' })
const express = require('express')
const cors    = require('cors')
const path    = require('path')

const app  = express()
const PORT = process.env.PORT || 3001
const PROD = process.env.NODE_ENV === 'production'

// ── CORS: only needed in dev (same server in production) ──────────────────
if (!PROD) {
  app.use(cors({
    origin: [
      'http://localhost:5173','http://localhost:5174',
      'http://localhost:5175','http://localhost:5176',
    ]
  }))
} else {
  app.use(cors())
}

app.use(express.json({ limit: '10mb' }))

// ── API routes ─────────────────────────────────────────────────────────────
app.use('/api/auth', require('./routes/auth'))
app.use('/api/data', require('./routes/data'))
app.use('/api/jobs',       require('./routes/jobs'))
app.use('/api/costing',    require('./routes/costing'))
app.use('/api/quotations', require('./routes/quotations'))
app.use('/api/schedule',   require('./routes/schedule'))

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// ── Serve React frontend in production ─────────────────────────────────────
if (PROD) {
  const dist = path.join(__dirname, '../client/dist')
  app.use(express.static(dist))
  // All non-API routes → React app
  app.get('*', (req, res) => {
    res.sendFile(path.join(dist, 'index.html'))
  })
}

app.listen(PORT, () => {
  console.log(`✅ PinnacleCostPlus running on port ${PORT} [${PROD ? 'production' : 'development'}]`)
})
