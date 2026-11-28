const rateLimit = require("express-rate-limit")

const make = (windowMinutes, max, message) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message },
  })

// OTP emails cost money and can be abused to spam inboxes
exports.otpLimiter = make(15, 8, "Too many code requests. Please try again in a few minutes.")
exports.authLimiter = make(15, 40, "Too many attempts. Please try again later.")
// LLM calls are the most expensive thing this server does
exports.aiLimiter = make(10, 30, "You're sending messages too quickly. Take a short break and try again.")
