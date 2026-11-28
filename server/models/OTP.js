const mongoose = require("mongoose")

const OTP_TTL_SECONDS = 10 * 60

const OTPSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    index: true,
  },
  // Stored as a bcrypt hash - never the raw code
  otpHash: {
    type: String,
    required: true,
  },
  attempts: {
    type: Number,
    default: 0,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    // MongoDB's TTL monitor deletes expired docs (runs ~every 60s);
    // the controller also checks expiry explicitly so it is never late.
    expires: OTP_TTL_SECONDS,
  },
})

const OTP = mongoose.model("OTP", OTPSchema)

module.exports = OTP
module.exports.OTP_TTL_SECONDS = OTP_TTL_SECONDS
