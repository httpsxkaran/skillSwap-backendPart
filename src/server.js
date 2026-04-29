const express = require('express')
const http = require('http')
const mongoose = require('mongoose')
const cors = require('cors')
const morgan = require('morgan')
require('dotenv').config()

const { initSocket } = require('./socket/socket')

// Routes
const authRoutes    = require('./routes/auth.routes')
const userRoutes    = require('./routes/user.routes')
const skillRoutes   = require('./routes/skill.routes')
const matchRoutes   = require('./routes/match.routes')
const chatRoutes    = require('./routes/chat.routes')
const swapRoutes    = require('./routes/swap.routes')

const app    = express()
const server = http.createServer(app)

// Init Socket.io
initSocket(server)

// Middleware
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }))
app.use(express.json())
app.use(morgan('dev'))

// Health check
app.get('/', (req, res) => res.json({ status: 'SkillSwap API running 🚀' }))

// API Routes
app.use('/api/auth',    authRoutes)
app.use('/api/users',   userRoutes)
app.use('/api/skills',  skillRoutes)
app.use('/api/matches', matchRoutes)
app.use('/api/chats',   chatRoutes)
app.use('/api/swaps',   swapRoutes)

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack)
  res.status(err.status || 500).json({ success: false, message: err.message || 'Server Error' })
})

// Connect to MongoDB and start server
const PORT = process.env.PORT || 5000
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/skillswap')
  .then(() => {
    console.log('✅ MongoDB connected')
    server.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`))
  })
  .catch(err => {
    console.error('❌ MongoDB connection error:', err)
    process.exit(1)
  })
