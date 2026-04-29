const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: 50,
  },
  username: {
    type: String,
    required: [true, 'Username is required'],
    unique: true,
    trim: true,
    lowercase: true,
    minlength: 3,
    maxlength: 30,
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: 6,
    select: false, // never return password in queries
  },
  bio: { type: String, maxlength: 300, default: '' },
  location: { type: String, default: '' },
  avatarColor: { type: String, default: '#C9A84C' },
  skillsOffer: [{ type: String, trim: true }],
  skillsWant:  [{ type: String, trim: true }],
  rating: { type: Number, default: 0 },
  totalRatings: { type: Number, default: 0 },
  swapsCompleted: { type: Number, default: 0 },
  isOnline: { type: Boolean, default: false },
  lastSeen: { type: Date, default: Date.now },
  profileComplete: { type: Boolean, default: false },
}, { timestamps: true })

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next()
  this.password = await bcrypt.hash(this.password, 12)
  next()
})

// Compare password
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password)
}

// Average rating virtual
userSchema.virtual('avgRating').get(function () {
  if (this.totalRatings === 0) return 0
  return (this.rating / this.totalRatings).toFixed(1)
})

module.exports = mongoose.model('User', userSchema)
