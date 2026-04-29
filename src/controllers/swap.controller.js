const SwapRequest = require('../models/SwapRequest.model')
const User        = require('../models/User.model')

// POST /api/swaps — send swap request
exports.sendRequest = async (req, res) => {
  try {
    const { toUserId, skillOffer, skillWant, message } = req.body

    // Prevent duplicate pending requests
    const existing = await SwapRequest.findOne({
      from: req.user._id, to: toUserId, status: 'pending'
    })
    if (existing) return res.status(400).json({ success: false, message: 'Request already sent' })

    const swap = await SwapRequest.create({
      from: req.user._id, to: toUserId, skillOffer, skillWant, message
    })
    await swap.populate('from to', 'name username avatar')
    res.status(201).json({ success: true, swap })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
}

// GET /api/swaps/received — incoming requests
exports.getReceived = async (req, res) => {
  try {
    const swaps = await SwapRequest.find({ to: req.user._id })
      .populate('from', 'name username avatar skillsOffer skillsWant')
      .sort({ createdAt: -1 })
    res.json({ success: true, swaps })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
}

// GET /api/swaps/sent — my sent requests
exports.getSent = async (req, res) => {
  try {
    const swaps = await SwapRequest.find({ from: req.user._id })
      .populate('to', 'name username avatar skillsOffer skillsWant')
      .sort({ createdAt: -1 })
    res.json({ success: true, swaps })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
}

// PUT /api/swaps/:id — accept or decline
exports.respondToRequest = async (req, res) => {
  try {
    const { status } = req.body // 'accepted' | 'declined'
    if (!['accepted','declined'].includes(status))
      return res.status(400).json({ success: false, message: 'Invalid status' })

    const swap = await SwapRequest.findById(req.params.id)
    if (!swap) return res.status(404).json({ success: false, message: 'Request not found' })
    if (swap.to.toString() !== req.user._id.toString())
      return res.status(403).json({ success: false, message: 'Not authorized' })

    swap.status = status
    await swap.save()
    await swap.populate('from to', 'name username avatar')

    res.json({ success: true, swap })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
}

// PUT /api/swaps/:id/complete — mark as completed + add rating
exports.completeSwap = async (req, res) => {
  try {
    const { rating, comment } = req.body
    const swap = await SwapRequest.findById(req.params.id)
    if (!swap) return res.status(404).json({ success: false, message: 'Swap not found' })
    if (swap.status !== 'accepted') return res.status(400).json({ success: false, message: 'Swap not accepted yet' })

    swap.status = 'completed'
    await swap.save()

    // Add review to the other user
    const otherUserId = swap.from.toString() === req.user._id.toString() ? swap.to : swap.from
    const otherUser   = await User.findById(otherUserId)
    otherUser.reviews.push({ from: req.user._id, rating, comment })
    otherUser.totalSwaps += 1
    // Recalculate avg rating
    const totalRating = otherUser.reviews.reduce((sum, r) => sum + r.rating, 0)
    otherUser.rating  = +(totalRating / otherUser.reviews.length).toFixed(1)
    await otherUser.save()

    res.json({ success: true, swap })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
}
