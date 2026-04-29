const { Server } = require('socket.io')
const jwt        = require('jsonwebtoken')
const User       = require('../models/User.model')

module.exports = (server) => {
  const io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    }
  })

  // Auth middleware for socket
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token
      if (!token) return next(new Error('Authentication required'))
      const decoded = jwt.verify(token, process.env.JWT_SECRET)
      const user    = await User.findById(decoded.id)
      if (!user) return next(new Error('User not found'))
      socket.user = user
      next()
    } catch (err) {
      next(new Error('Invalid token'))
    }
  })

  io.on('connection', async (socket) => {
    const user = socket.user
    console.log(`⚡ ${user.name} connected [${socket.id}]`)

    // Mark user online
    await User.findByIdAndUpdate(user._id, { isOnline: true, socketId: socket.id, lastSeen: new Date() })

    // Join personal room
    socket.join(user._id.toString())

    // Broadcast online status
    socket.broadcast.emit('user:online', { userId: user._id })

    // ── CHAT EVENTS ──
    socket.on('chat:join', (conversationId) => {
      socket.join(`conv:${conversationId}`)
    })

    socket.on('chat:leave', (conversationId) => {
      socket.leave(`conv:${conversationId}`)
    })

    socket.on('chat:typing', ({ conversationId, isTyping }) => {
      socket.to(`conv:${conversationId}`).emit('chat:typing', {
        userId: user._id, name: user.name, isTyping
      })
    })

    socket.on('chat:message', async ({ conversationId, text }) => {
      try {
        const Message      = require('../models/Message.model')
        const Conversation = require('../models/Conversation.model')

        const message = await Message.create({
          conversation: conversationId, sender: user._id, text
        })
        await message.populate('sender', 'name username avatar')

        await Conversation.findByIdAndUpdate(conversationId, {
          lastMessage: { text, sender: user._id, createdAt: new Date() }
        })

        // Send to everyone in the conversation room
        io.to(`conv:${conversationId}`).emit('chat:message', {
          conversationId, message
        })
      } catch (err) {
        socket.emit('error', { message: err.message })
      }
    })

    // ── SWAP EVENTS ──
    socket.on('swap:request', ({ receiverId, swapData }) => {
      io.to(receiverId).emit('swap:request', { from: user.name, ...swapData })
    })

    // ── DISCONNECT ──
    socket.on('disconnect', async () => {
      console.log(`💤 ${user.name} disconnected`)
      await User.findByIdAndUpdate(user._id, {
        isOnline: false, socketId: null, lastSeen: new Date()
      })
      socket.broadcast.emit('user:offline', { userId: user._id })
    })
  })

  // Make io accessible from controllers via app.get('io')
  server.on('listening', () => {
    server.app = server.app || {}
  })

  // Attach io to app — done in index.js via app.set('io', io)
  return io
}
