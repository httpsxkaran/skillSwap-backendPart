const express = require('express')
const router  = express.Router()
const { getMatches } = require('../controllers/match.controller')
const { protect }   = require('../middleware/auth.middleware')

router.get('/', protect, getMatches)

module.exports = router
