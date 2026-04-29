const express = require('express')
const router  = express.Router()
const { getProfile, updateProfile, searchUsers } = require('../controllers/user.controller')
const { protect } = require('../middleware/auth.middleware')

router.get('/search',          protect, searchUsers)
router.get('/:username',       protect, getProfile)
router.put('/profile',         protect, updateProfile)

module.exports = router
