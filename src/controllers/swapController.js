const SwapRequest = require('../models/SwapRequest')
const Conversation = require('../models/Conversation')

// @POST /api/swaps — send a swap request
const sendRequest = async (req, res, next) => {
  try {
    const { to, skillOffered, skillWanted, message } = req.body

    // Prevent duplicate pending requests
    const existing = await SwapRequest.findOne({
      from: req.user._id, to, status: 'pending'
    })
    if (existing) {
      return res.status(400).json({ success: false, message: 'You already sent a request to this user' })
    }

    const swapRequest = await SwapRequest.create({
      from: req.user._id, to, skillOffered, skillWanted, message
    })

    await swapRequest.populate('from to', 'name username avatarColor')
    res.status(201).json({ success: true, swapRequest })
  } catch (error) {
    next(error)
  }
}

// @GET /api/swaps — get my swap requests
const getRequests = async (req, res, next) => {
  try {
    const requests = await SwapRequest.find({
      $or: [{ from: req.user._id }, { to: req.user._id }]
    })
    .populate('from to', 'name username avatarColor skillsOffer skillsWant')
    .sort('-createdAt')

    const incoming = requests.filter(r => r.to._id.toString() === req.user._id.toString())
    const outgoing = requests.filter(r => r.from._id.toString() === req.user._id.toString())

    res.json({ success: true, incoming, outgoing })
  } catch (error) {
    next(error)
  }
}

// @PUT /api/swaps/:id — accept or decline
const respondToRequest = async (req, res, next) => {
  try {
    const { status } = req.body // 'accepted' or 'declined'
    const swapRequest = await SwapRequest.findById(req.params.id)

    if (!swapRequest) {
      return res.status(404).json({ success: false, message: 'Request not found' })
    }
    if (swapRequest.to.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' })
    }
    if (swapRequest.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Request already responded to' })
    }

    swapRequest.status = status
    await swapRequest.save()

    // If accepted, create a conversation between the two users
    if (status === 'accepted') {
      const existing = await Conversation.findOne({
        participants: { $all: [req.user._id, swapRequest.from] }
      })
      if (!existing) {
        await Conversation.create({
          participants: [req.user._id, swapRequest.from],
          swapRequest: swapRequest._id,
        })
      }
    }

    await swapRequest.populate('from to', 'name username avatarColor')
    res.json({ success: true, swapRequest })
  } catch (error) {
    next(error)
  }
}

module.exports = { sendRequest, getRequests, respondToRequest }
