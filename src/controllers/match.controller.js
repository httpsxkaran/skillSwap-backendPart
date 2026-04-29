const User = require('../models/User.model')

// Skill matching algorithm
// Score is calculated based on:
// 1. How many of your WANTS match their OFFERS  (50 pts each)
// 2. How many of their WANTS match your OFFERS  (50 pts each)
// 3. Location bonus                             (20 pts)

function calculateMatchScore(currentUser, candidate) {
  let score = 0
  const myOffers = currentUser.skillsOffer.map(s => s.toLowerCase())
  const myWants  = currentUser.skillsWant.map(s => s.toLowerCase())
  const theirOffers = candidate.skillsOffer.map(s => s.toLowerCase())
  const theirWants  = candidate.skillsWant.map(s => s.toLowerCase())

  // My wants vs their offers
  const wantMatches = myWants.filter(w => theirOffers.some(o => o.includes(w) || w.includes(o)))
  score += wantMatches.length * 50

  // Their wants vs my offers
  const offerMatches = theirWants.filter(w => myOffers.some(o => o.includes(w) || w.includes(o)))
  score += offerMatches.length * 50

  // Location bonus
  if (currentUser.location && candidate.location &&
      currentUser.location.toLowerCase() === candidate.location.toLowerCase()) {
    score += 20
  }

  const maxScore = Math.max(myWants.length + theirWants.length, 1) * 50
  const percentage = Math.min(Math.round((score / maxScore) * 100), 99)

  return {
    score,
    percentage,
    wantMatches,
    offerMatches,
  }
}

// GET /api/matches
exports.getMatches = async (req, res) => {
  try {
    const currentUser = req.user

    if (!currentUser.skillsOffer?.length && !currentUser.skillsWant?.length) {
      return res.json({ success: true, matches: [], message: 'Complete your profile to get matches' })
    }

    // Find all users except current user
    const candidates = await User.find({
      _id: { $ne: currentUser._id },
      profileComplete: true,
      $or: [
        { skillsOffer: { $exists: true, $not: { $size: 0 } } },
        { skillsWant:  { $exists: true, $not: { $size: 0 } } },
      ]
    })

    // Score each candidate
    const scored = candidates
      .map(candidate => ({
        user: candidate,
        ...calculateMatchScore(currentUser, candidate),
      }))
      .filter(m => m.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 20) // top 20

    res.json({ success: true, matches: scored })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
}
