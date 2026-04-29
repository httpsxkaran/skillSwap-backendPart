const Conversation = require('../models/Conversation')
const Message = require('../models/Message')

// @GET /api/chat/conversations
const getConversations = async (req, res, next) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user._id
    })
    .populate('participants', 'name username avatarColor isOnline lastSeen')
    .populate('lastMessage')
    .sort('-updatedAt')

    res.json({ success: true, conversations })
  } catch (error) {
    next(error)
  }
}

// @GET /api/chat/conversations/:id/messages
const getMessages = async (req, res, next) => {
  try {
    const conversation = await Conversation.findById(req.params.id)
    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found' })
    }
    if (!conversation.participants.includes(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Not authorized' })
    }

    const messages = await Message.find({ conversation: req.params.id })
      .populate('sender', 'name username avatarColor')
      .sort('createdAt')

    // Mark messages as read
    await Message.updateMany(
      { conversation: req.params.id, sender: { $ne: req.user._id }, read: false },
      { read: true }
    )

    res.json({ success: true, messages })
  } catch (error) {
    next(error)
  }
}

// @POST /api/chat/conversations/:id/messages — send a message (REST fallback)
const sendMessage = async (req, res, next) => {
  try {
    const { text } = req.body
    const conversation = await Conversation.findById(req.params.id)
    if (!conversation || !conversation.participants.includes(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Not authorized' })
    }

    const message = await Message.create({
      conversation: req.params.id,
      sender: req.user._id,
      text,
    })

    conversation.lastMessage = message._id
    await conversation.save()

    await message.populate('sender', 'name username avatarColor')
    res.status(201).json({ success: true, message })
  } catch (error) {
    next(error)
  }
}

module.exports = { getConversations, getMessages, sendMessage }
