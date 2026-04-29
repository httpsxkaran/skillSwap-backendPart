const express = require('express')
const router  = express.Router()
const { protect } = require('../middleware/auth.middleware')

const SKILL_CATEGORIES = {
  Tech:      ['React','Python','JavaScript','Node.js','SQL','Machine Learning','Data Science','Figma','UI/UX','Flutter','AWS','TypeScript'],
  Creative:  ['Photography','Graphic Design','Video Editing','Drawing','Illustration','Music Production','After Effects','3D Modeling'],
  Language:  ['French','Spanish','Japanese','German','Mandarin','Hindi','Arabic','English'],
  Wellness:  ['Yoga','Meditation','Fitness','Nutrition','Dance','Cooking'],
  Business:  ['Finance','SEO','Marketing','Public Speaking','Excel','Writing','Copywriting'],
}

// GET /api/skills — list all skill categories
router.get('/', (req, res) => {
  res.json({ success: true, categories: SKILL_CATEGORIES })
})

// GET /api/skills/trending — most wanted skills
router.get('/trending', protect, async (req, res) => {
  try {
    const User = require('../models/User.model')
    const result = await User.aggregate([
      { $unwind: '$skillsWant' },
      { $group: { _id: '$skillsWant', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
      { $project: { skill: '$_id', count: 1, _id: 0 } }
    ])
    res.json({ success: true, trending: result })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

module.exports = router
