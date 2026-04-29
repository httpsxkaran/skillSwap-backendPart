const mongoose = require('mongoose')

const swapRequestSchema = new mongoose.Schema({
  from: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  to: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  skillOffered: { type: String, required: true },
  skillWanted:  { type: String, required: true },
  message:      { type: String, maxlength: 300, default: '' },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'declined', 'completed'],
    default: 'pending',
  },
}, { timestamps: true })

module.exports = mongoose.model('SwapRequest', swapRequestSchema)
