const mongoose = require('mongoose')
const bcrypt   = require('bcryptjs')

const userSchema = new mongoose.Schema({
  name:     { type: String, required: true, trim: true },
  username: { type: String, required: true, unique: true, lowercase: true, trim: true },
  email:    { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true, minlength: 6 },
  avatar:   { color: { type: String, default: '#C9A84C' } },
  bio:      { type: String, maxlength: 300, default: '' },
  location: { type: String, default: '' },

  // Skills
  skillsOffer: [{ type: String, trim: true }],
  skillsWant:  [{ type: String, trim: true }],

  // Stats
  rating:     { type: Number, default: 0 },
  totalSwaps: { type: Number, default: 0 },
  reviews:    [{ from: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, rating: Number, comment: String, createdAt: { type: Date, default: Date.now } }],

  // Online status
  isOnline:   { type: Boolean, default: false },
  lastSeen:   { type: Date, default: Date.now },

  profileComplete: { type: Boolean, default: false },
}, { timestamps: true })

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next()
  this.password = await bcrypt.hash(this.password, 12)
  next()
})

// Compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password)
}

// Remove password from JSON output
userSchema.methods.toJSON = function() {
  const obj = this.toObject()
  delete obj.password
  return obj
}

module.exports = mongoose.model('User', userSchema)
