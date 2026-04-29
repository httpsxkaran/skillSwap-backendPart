const Chat = require('../models/Chat.model')
const User = require('../models/User.model')

// GET /api/chats — get all chats for current user
exports.getChats = async (req, res) => {
  try {
    const chats = await Chat.find({ participants: req.user._id })
      .populate('participants', 'name username avatar isOnline lastSeen')
      .sort({ updatedAt: -1 })
    res.json({ success: true, chats })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
}

// GET /api/chats/:chatId — get messages for a chat
exports.getMessages = async (req, res) => {
  try {
    const chat = await Chat.findById(req.params.chatId)
      .populate('messages.sender', 'name username avatar')
    if (!chat) return res.status(404).json({ success: false, message: 'Chat not found' })

    // Check user is participant
    if (!chat.participants.includes(req.user._id.toString())) {
      return res.status(403).json({ success: false, message: 'Not authorized' })
    }

    // Mark messages as read
    chat.messages.forEach(msg => {
      if (msg.sender.toString() !== req.user._id.toString()) msg.read = true
    })
    await chat.save()

    res.json({ success: true, messages: chat.messages })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
}

// POST /api/chats/:userId — start or get chat with a user
exports.getOrCreateChat = async (req, res) => {
  try {
    const otherUserId = req.params.userId

    // Find existing chat
    let chat = await Chat.findOne({
      participants: { $all: [req.user._id, otherUserId] }
    }).populate('participants', 'name username avatar isOnline')

    // Create if doesn't exist
    if (!chat) {
      chat = await Chat.create({ participants: [req.user._id, otherUserId], messages: [] })
      chat = await chat.populate('participants', 'name username avatar isOnline')
    }

    res.json({ success: true, chat })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
}

// POST /api/chats/:chatId/message — send a message (REST fallback, socket is primary)
exports.sendMessage = async (req, res) => {
  try {
    const { content } = req.body
    if (!content) return res.status(400).json({ success: false, message: 'Message cannot be empty' })

    const chat = await Chat.findById(req.params.chatId)
    if (!chat) return res.status(404).json({ success: false, message: 'Chat not found' })

    const message = { sender: req.user._id, content }
    chat.messages.push(message)
    chat.lastMessage = { content, sender: req.user._id, createdAt: new Date() }
    await chat.save()

    const populated = await chat.populate('messages.sender', 'name username avatar')
    const newMsg = populated.messages[populated.messages.length - 1]

    res.status(201).json({ success: true, message: newMsg })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
}

// GET /api/chats/unread — unread message count
exports.getUnreadCount = async (req, res) => {
  try {
    const chats = await Chat.find({ participants: req.user._id })
    const count = chats.reduce((total, chat) => {
      return total + chat.messages.filter(m =>
        m.sender.toString() !== req.user._id.toString() && !m.read
      ).length
    }, 0)
    res.json({ success: true, count })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
}
