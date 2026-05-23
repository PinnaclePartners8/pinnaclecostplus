const express = require('express')
const router  = express.Router()

// GET all
router.get('/', (req, res) => {
  res.json({ message: 'costing route OK', data: [] })
})

// POST new
router.post('/', (req, res) => {
  res.json({ message: 'costing created', data: req.body })
})

// PUT update
router.put('/:id', (req, res) => {
  res.json({ message: 'costing updated', id: req.params.id })
})

// DELETE
router.delete('/:id', (req, res) => {
  res.json({ message: 'costing deleted', id: req.params.id })
})

module.exports = router
