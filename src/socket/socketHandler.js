const jwt = require('jsonwebtoken')
const User = require('../models/User')
const Message = require('../models/Message')
const Conversation = require('../models/Conversation')

const socketHandler = (io) => {

  // Auth middleware for socket connections
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token
      if (!token) return next(new Error('Authentication error'))
      const decoded = jwt.verify(token, process.env.JWT_SECRET)
      const user = await User.findById(decoded.id)
      if (!user) return next(new Error('User not found'))
      socket.user = user
      next()
    } catch (err) {
      next(new Error('Authentication error'))
    }
  })

  io.on('connection', async (socket) => {
    console.log(`🔌 User connected: ${socket.user.username}`)

    // Mark user online
    await User.findByIdAndUpdate(socket.user._id, { isOnline: true })

    // Join personal room for DMs/notifications
    socket.join(socket.user._id.toString())

    // Notify others this user is online
    socket.broadcast.emit('user:online', { userId: socket.user._id })

    // ── Join a conversation room ──
    socket.on('conversation:join', (conversationId) => {
      socket.join(conversationId)
      console.log(`📬 ${socket.user.username} joined conversation ${conversationId}`)
    })

    // ── Send a message ──
    socket.on('message:send', async (data) => {
      try {
        const { conversationId, text } = data

        const conversation = await Conversation.findById(conversationId)
        if (!conversation || !conversation.participants.includes(socket.user._id)) return

        const message = await Message.create({
          conversation: conversationId,
          sender: socket.user._id,
          text,
        })

        conversation.lastMessage = message._id
        await conversation.save()

        await message.populate('sender', 'name username avatarColor')

        // Emit to everyone in the conversation room
        io.to(conversationId).emit('message:new', message)

        // Send notification to recipient's personal room if not in conversation
        const recipientId = conversation.participants
          .find(p => p.toString() !== socket.user._id.toString())
        if (recipientId) {
          io.to(recipientId.toString()).emit('notification:message', {
            from: { name: socket.user.name, username: socket.user.username },
            conversationId,
            preview: text.slice(0, 50),
          })
        }
      } catch (err) {
        socket.emit('error', { message: 'Failed to send message' })
      }
    })

    // ── Typing indicator ──
    socket.on('typing:start', (conversationId) => {
      socket.to(conversationId).emit('typing:start', {
        userId: socket.user._id,
        username: socket.user.username,
      })
    })

    socket.on('typing:stop', (conversationId) => {
      socket.to(conversationId).emit('typing:stop', { userId: socket.user._id })
    })

    // ── Swap request notification ──
    socket.on('swap:notify', (data) => {
      // Notify recipient of new swap request in real time
      io.to(data.toUserId).emit('swap:request', {
        from: { name: socket.user.name, username: socket.user.username },
        skillOffered: data.skillOffered,
        skillWanted: data.skillWanted,
      })
    })

    // ── Disconnect ──
    socket.on('disconnect', async () => {
      console.log(`❌ User disconnected: ${socket.user.username}`)
      await User.findByIdAndUpdate(socket.user._id, {
        isOnline: false,
        lastSeen: Date.now(),
      })
      socket.broadcast.emit('user:offline', { userId: socket.user._id })
    })
  })
}

module.exports = socketHandler
