const mongoose = require('mongoose')

const conversationSchema = new mongoose.Schema({
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  lastMessage:  { text: String, sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, createdAt: Date },
  swapRequest:  { type: mongoose.Schema.Types.ObjectId, ref: 'SwapRequest' },
  unreadCount:  { type: Map, of: Number, default: {} }
}, { timestamps: true })

conversationSchema.index({ participants: 1 })
module.exports = mongoose.model('Conversation', conversationSchema)
