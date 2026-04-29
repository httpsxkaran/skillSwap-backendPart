const User = require('../models/User')
const generateToken = require('../utils/generateToken')

// @POST /api/auth/register
const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body
    const existing = await User.findOne({ email })
    if (existing) {
      return res.status(400).json({ success: false, message: 'Email already registered' })
    }
    // Generate a temp username from email
    const baseUsername = email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '')
    let username = baseUsername
    let count = 1
    while (await User.findOne({ username })) {
      username = `${baseUsername}${count++}`
    }
    const user = await User.create({ name, email, password, username })
    const token = generateToken(user._id)
    res.status(201).json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        username: user.username,
        profileComplete: user.profileComplete,
      },
    })
  } catch (error) {
    next(error)
  }
}

// @POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' })
    }
    const user = await User.findOne({ email }).select('+password')
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' })
    }
    user.isOnline = true
    await user.save()
    const token = generateToken(user._id)
    res.json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        username: user.username,
        bio: user.bio,
        location: user.location,
        avatarColor: user.avatarColor,
        skillsOffer: user.skillsOffer,
        skillsWant: user.skillsWant,
        profileComplete: user.profileComplete,
      },
    })
  } catch (error) {
    next(error)
  }
}

// @GET /api/auth/me
const getMe = async (req, res) => {
  res.json({ success: true, user: req.user })
}

// @POST /api/auth/logout
const logout = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { isOnline: false, lastSeen: Date.now() })
    res.json({ success: true, message: 'Logged out' })
  } catch (error) {
    next(error)
  }
}

module.exports = { register, login, getMe, logout }
