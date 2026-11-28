const bcrypt = require("bcrypt")
const crypto = require("crypto")
const User = require("../models/User")
const mailSender = require("../utils/mailSender")
const {
  resetPasswordTemplate,
} = require("../mail/templates/resetPasswordTemplate")

const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex")

const clientUrl = () =>
  (process.env.CLIENT_URL || "http://localhost:3000")
    .split(",")[0]
    .trim()
    .replace(/\/$/, "")

// POST /auth/reset-password-token
exports.resetPasswordToken = async (req, res) => {
  const genericOk = {
    success: true,
    message:
      "If an account exists for this email, a reset link is on its way.",
  }
  try {
    const email = String(req.body.email || "").trim().toLowerCase()
    if (!email) {
      return res
        .status(400)
        .json({ success: false, message: "Email is required" })
    }

    const user = await User.findOne({ email })
    // Don't reveal whether the email is registered
    if (!user) return res.json(genericOk)

    const token = crypto.randomBytes(32).toString("hex")
    // Store only a hash of the token, like a password
    user.token = hashToken(token)
    user.resetPasswordExpires = Date.now() + 60 * 60 * 1000
    await user.save()

    await mailSender(
      email,
      "Reset your SkillBridge password",
      resetPasswordTemplate(user.firstName, `${clientUrl()}/update-password/${token}`)
    )

    return res.json(genericOk)
  } catch (error) {
    console.error("resetPasswordToken error:", error.message)
    return res.status(502).json({
      success: false,
      message: "Could not send the reset email. Please try again shortly.",
    })
  }
}

// POST /auth/reset-password
exports.resetPassword = async (req, res) => {
  try {
    const { password, confirmPassword, token } = req.body

    if (!token || !password) {
      return res
        .status(400)
        .json({ success: false, message: "Missing token or password" })
    }
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters",
      })
    }
    if (confirmPassword !== password) {
      return res
        .status(400)
        .json({ success: false, message: "Passwords do not match" })
    }

    const user = await User.findOne({
      token: hashToken(token),
      resetPasswordExpires: { $gt: Date.now() },
    })
    if (!user) {
      return res.status(400).json({
        success: false,
        message: "This reset link is invalid or has expired. Request a new one.",
      })
    }

    user.password = await bcrypt.hash(password, 10)
    // One-time link: invalidate after use
    user.token = undefined
    user.resetPasswordExpires = undefined
    await user.save()

    return res.json({ success: true, message: "Password reset successful" })
  } catch (error) {
    console.error("resetPassword error:", error.message)
    return res
      .status(500)
      .json({ success: false, message: "Could not reset password" })
  }
}
