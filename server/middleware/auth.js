const jwt = require("jsonwebtoken")
const User = require("../models/User")

const extractToken = (req) => {
  // Prefer the Authorization header (what the SPA sends); fall back to cookie/body
  const header = req.header("Authorization")
  if (header && header.startsWith("Bearer ")) return header.slice(7).trim()
  return req.cookies?.token || req.body?.token || null
}

// Verifies the JWT and loads the user's current role from the DB
exports.auth = async (req, res, next) => {
  const token = extractToken(req)
  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "Please log in to continue" })
  }

  let decoded
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET)
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Your session has expired. Please log in again.",
    })
  }

  try {
    const user = await User.findById(decoded.id).select("accountType email")
    if (!user) {
      return res
        .status(401)
        .json({ success: false, message: "Account no longer exists" })
    }
    req.user = {
      id: user._id.toString(),
      email: user.email,
      accountType: user.accountType,
    }
    next()
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Could not validate session" })
  }
}

// Optional auth: attaches req.user when a valid token is present, never blocks
exports.optionalAuth = async (req, res, next) => {
  const token = extractToken(req)
  if (!token) return next()
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    const user = await User.findById(decoded.id).select("accountType email")
    if (user) {
      req.user = {
        id: user._id.toString(),
        email: user.email,
        accountType: user.accountType,
      }
    }
  } catch (error) {
    // ignore invalid tokens for optional routes
  }
  next()
}

const requireRole = (role) => (req, res, next) => {
  if (req.user?.accountType !== role) {
    return res.status(403).json({
      success: false,
      message: `This is a protected route for ${role}s`,
    })
  }
  next()
}

exports.isStudent = requireRole("Student")
exports.isInstructor = requireRole("Instructor")
exports.isAdmin = requireRole("Admin")
