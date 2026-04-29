require('dotenv').config()
const express = require('express')
const http = require('http')
const { Server } = require('socket.io')
const cors = require('cors')
const rateLimit = require('express-rate-limit')
const connectDB = require('./config/db')
const errorHandler = require('./middleware/errorHandler')
const socketHandler = require('./socket/socketHandler')

// Connect to MongoDB
connectDB()

const app = express()
const server = http.createServer(app)

// Socket.io setup
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
  },
})
socketHandler(io)

// Middleware
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Rate limiting
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100 })
app.use('/api/', limiter)

// Health check
app.get('/', (req, res) => res.json({ message: '🚀 SkillSwap API is running', status: 'ok' }))

// Routes
app.use('/api/auth',  require('./routes/auth'))
app.use('/api/users', require('./routes/users'))
app.use('/api/swaps', require('./routes/swaps'))
app.use('/api/chat',  require('./routes/chat'))

// 404
app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found' }))

// Error handler
app.use(errorHandler)

const PORT = process.env.PORT || 5000
server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`)
  console.log(`📡 Socket.io ready`)
  console.log(`🌍 Client URL: ${process.env.CLIENT_URL || 'http://localhost:5173'}`)
})
