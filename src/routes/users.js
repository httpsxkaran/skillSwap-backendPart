const express = require('express')
const router = express.Router()
const { updateProfile, getUser, getMatches, searchBySkill, rateUser } = require('../controllers/userController')
const { protect } = require('../middleware/auth')

router.put('/profile',   protect, updateProfile)
router.get('/matches',   protect, getMatches)
router.get('/search',    protect, searchBySkill)
router.get('/:id',       protect, getUser)
router.post('/:id/rate', protect, rateUser)

module.exports = router
