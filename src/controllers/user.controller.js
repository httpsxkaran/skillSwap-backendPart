const User = require('../models/User.model')

// GET /api/users/profile/:username
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findOne({ username: req.params.username })
    if (!user) return res.status(404).json({ success: false, message: 'User not found' })
    res.json({ success: true, user })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
}

// PUT /api/users/profile
exports.updateProfile = async (req, res) => {
  try {
    const { username, bio, location, skillsOffer, skillsWant, avatar } = req.body
    
    // Check username not taken by someone else
    if (username) {
      const existing = await User.findOne({ username, _id: { $ne: req.user._id } })
      if (existing) return res.status(400).json({ success: false, message: 'Username already taken' })
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { username, bio, location, skillsOffer, skillsWant, avatar, profileComplete: true },
      { new: true, runValidators: true }
    )
    res.json({ success: true, user })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
}

// GET /api/users/search?q=react
exports.searchUsers = async (req, res) => {
  try {
    const { q } = req.query
    const users = await User.find({
      _id: { $ne: req.user._id },
      $or: [
        { skillsOffer: { $regex: q, $options: 'i' } },
        { skillsWant:  { $regex: q, $options: 'i' } },
        { username:    { $regex: q, $options: 'i' } },
        { name:        { $regex: q, $options: 'i' } },
      ]
    }).limit(20)
    res.json({ success: true, users })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
}

// PUT /api/users/online
exports.setOnlineStatus = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { isOnline: req.body.isOnline, lastSeen: new Date() },
      { new: true }
    )
    res.json({ success: true, user })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
}
