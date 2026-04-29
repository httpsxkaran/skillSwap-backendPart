const jwt  = require('jsonwebtoken')
const User = require('../models/User.model')

const signToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE || '7d' })

// POST /api/auth/register
exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body
    if (!name || !email || !password)
      return res.status(400).json({ success: false, message: 'Please provide name, email and password' })

    const exists = await User.findOne({ email })
    if (exists) return res.status(400).json({ success: false, message: 'Email already registered' })

    // Generate username from name
    const baseUsername = name.toLowerCase().replace(/\s+/g, '') 
    const count = await User.countDocuments({ username: new RegExp(`^${baseUsername}`) })
    const username = count === 0 ? baseUsername : `${baseUsername}${count}`

    const user  = await User.create({ name, email, password, username })
    const token = signToken(user._id)

    res.status(201).json({ success: true, token, user })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
}

// POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body
    if (!email || !password)
      return res.status(400).json({ success: false, message: 'Please provide email and password' })

    const user = await User.findOne({ email }).select('+password')
    if (!user || !(await user.comparePassword(password)))
      return res.status(401).json({ success: false, message: 'Invalid email or password' })

    const token = signToken(user._id)
    user.password = undefined
    res.json({ success: true, token, user })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
}

// GET /api/auth/me
exports.getMe = async (req, res) => {
  res.json({ success: true, user: req.user })
}
