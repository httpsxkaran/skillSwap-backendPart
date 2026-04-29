const express = require('express')
const router  = express.Router()
const { sendSwapRequest, respondToSwap, getIncoming, getOutgoing, completeSwap } = require('../controllers/swap.controller')
const { protect } = require('../middleware/auth.middleware')

router.post('/request',         protect, sendSwapRequest)
router.get('/incoming',         protect, getIncoming)
router.get('/outgoing',         protect, getOutgoing)
router.put('/:id/respond',      protect, respondToSwap)
router.put('/:id/complete',     protect, completeSwap)

module.exports = router
