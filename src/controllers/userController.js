const User = require('../models/User')

// @PUT /api/users/profile — complete profile setup
const updateProfile = async (req, res, next) => {
  try {
    const { username, bio, location, skillsOffer, skillsWant, avatarColor } = req.body

    // Check username not taken by another user
    if (username) {
      const taken = await User.findOne({ username, _id: { $ne: req.user._id } })
      if (taken) return res.status(400).json({ success: false, message: 'Username already taken' })
    }

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      {
        username: username || req.user.username,
        bio, location, skillsOffer, skillsWant, avatarColor,
        profileComplete: true,
      },
      { new: true, runValidators: true }
    )
    res.json({ success: true, user: updated })
  } catch (error) {
    next(error)
  }
}

// @GET /api/users/:id — get user profile
const getUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password')
    if (!user) return res.status(404).json({ success: false, message: 'User not found' })
    res.json({ success: true, user })
  } catch (error) {
    next(error)
  }
}

// @GET /api/users/matches — skill matching algorithm
const getMatches = async (req, res, next) => {
  try {
    const currentUser = await User.findById(req.user._id)
    const { skillsOffer, skillsWant } = currentUser

    // Find users where:
    // - they offer something I want
    // - they want something I offer
    const potentialMatches = await User.find({
      _id: { $ne: req.user._id },
      profileComplete: true,
      $or: [
        { skillsOffer: { $in: skillsWant } },
        { skillsWant: { $in: skillsOffer } },
      ],
    }).select('-password')

    // Score each match
    const scored = potentialMatches.map(user => {
      let score = 0
      const theyOfferIWant = user.skillsOffer.filter(s => skillsWant.includes(s)).length
      const theyWantIOffer = user.skillsWant.filter(s => skillsOffer.includes(s)).length
      score += theyOfferIWant * 40  // they have what I want = high value
      score += theyWantIOffer * 35  // they want what I have = mutual benefit
      if (user.location === currentUser.location) score += 15  // same city bonus
      if (user.swapsCompleted > 0) score += 10               // experienced bonus
      const matchPercent = Math.min(99, Math.round(score))
      return { ...user.toObject(), matchPercent }
    })

    // Sort by match score descending
    scored.sort((a, b) => b.matchPercent - a.matchPercent)

    res.json({ success: true, count: scored.length, matches: scored })
  } catch (error) {
    next(error)
  }
}

// @GET /api/users/search?skill=React — search by skill
const searchBySkill = async (req, res, next) => {
  try {
    const { skill, location } = req.query
    const query = {
      _id: { $ne: req.user._id },
      profileComplete: true,
    }
    if (skill) query.skillsOffer = { $regex: skill, $options: 'i' }
    if (location) query.location = { $regex: location, $options: 'i' }

    const users = await User.find(query).select('-password').limit(20)
    res.json({ success: true, count: users.length, users })
  } catch (error) {
    next(error)
  }
}

// @POST /api/users/:id/rate — rate a user after swap
const rateUser = async (req, res, next) => {
  try {
    const { rating } = req.body
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, message: 'Rating must be 1-5' })
    }
    const user = await User.findById(req.params.id)
    if (!user) return res.status(404).json({ success: false, message: 'User not found' })
    user.rating += rating
    user.totalRatings += 1
    await user.save()
    res.json({ success: true, avgRating: user.avgRating })
  } catch (error) {
    next(error)
  }
}

module.exports = { updateProfile, getUser, getMatches, searchBySkill, rateUser }
