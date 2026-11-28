const bcrypt = require("bcrypt")
const crypto = require("crypto")
const jwt = require("jsonwebtoken")
const User = require("../models/User")
const OTP = require("../models/OTP")
const Profile = require("../models/Profile")
const mailSender = require("../utils/mailSender")
const emailTemplate = require("../mail/templates/emailVerificationTemplate")
const { passwordUpdated } = require("../mail/templates/passwordUpdate")

const { OTP_TTL_SECONDS } = OTP
const OTP_RESEND_COOLDOWN_SECONDS = 45
const OTP_MAX_ATTEMPTS = 5
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const ALLOWED_SIGNUP_ROLES = ["Student", "Instructor"]

const normalizeEmail = (email) => String(email || "").trim().toLowerCase()

const generateOtp = () =>
  // Cryptographically secure 6-digit code (000000-999999, zero padded)
  crypto.randomInt(0, 1_000_000).toString().padStart(6, "0")

const signToken = (user) =>
  jwt.sign(
    { email: user.email, id: user._id, accountType: user.accountType },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  )

// POST /auth/sendotp
exports.sendotp = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email)
    if (!EMAIL_RE.test(email)) {
      return res
        .status(400)
        .json({ success: false, message: "Please enter a valid email address" })
    }

    if (await User.exists({ email })) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists. Please log in.",
      })
    }

    // Throttle resends so the inbox (and our mail quota) isn't spammed
    const latest = await OTP.findOne({ email }).sort({ createdAt: -1 })
    if (latest) {
      const secondsSince = (Date.now() - latest.createdAt.getTime()) / 1000
      if (secondsSince < OTP_RESEND_COOLDOWN_SECONDS) {
        const wait = Math.ceil(OTP_RESEND_COOLDOWN_SECONDS - secondsSince)
        return res.status(429).json({
          success: false,
          message: `Please wait ${wait}s before requesting a new code`,
          retryAfter: wait,
        })
      }
    }

    const otp = generateOtp()
    const otpHash = await bcrypt.hash(otp, 8)

    // Only one live code per email - a resend invalidates the previous one
    await OTP.deleteMany({ email })
    const otpDoc = await OTP.create({ email, otpHash })

    try {
      await mailSender(
        email,
        "Your SkillBridge verification code",
        emailTemplate(otp, Math.round(OTP_TTL_SECONDS / 60))
      )
    } catch (mailError) {
      await OTP.deleteOne({ _id: otpDoc._id })
      return res.status(502).json({
        success: false,
        message:
          "We couldn't send the verification email right now. Please try again in a minute.",
      })
    }

    return res.status(200).json({
      success: true,
      message: "Verification code sent. Check your inbox (and spam folder).",
      expiresIn: OTP_TTL_SECONDS,
      resendAfter: OTP_RESEND_COOLDOWN_SECONDS,
    })
  } catch (error) {
    console.error("sendotp error:", error)
    return res
      .status(500)
      .json({ success: false, message: "Could not send verification code" })
  }
}

// POST /auth/signup
exports.signup = async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      password,
      confirmPassword,
      accountType = "Student",
    } = req.body
    const email = normalizeEmail(req.body.email)
    const otp = String(req.body.otp || "").replace(/\D/g, "")

    if (!firstName?.trim() || !lastName?.trim() || !email || !password || !otp) {
      return res
        .status(400)
        .json({ success: false, message: "All fields are required" })
    }
    if (!ALLOWED_SIGNUP_ROLES.includes(accountType)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid account type" })
    }
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters",
      })
    }
    if (password !== confirmPassword) {
      return res
        .status(400)
        .json({ success: false, message: "Passwords do not match" })
    }
    if (await User.exists({ email })) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists. Please log in.",
      })
    }

    const otpDoc = await OTP.findOne({ email }).sort({ createdAt: -1 })
    const expired =
      !otpDoc ||
      Date.now() - otpDoc.createdAt.getTime() > OTP_TTL_SECONDS * 1000
    if (expired) {
      return res.status(400).json({
        success: false,
        code: "OTP_EXPIRED",
        message: "This code has expired. Please request a new one.",
      })
    }
    if (otpDoc.attempts >= OTP_MAX_ATTEMPTS) {
      await OTP.deleteMany({ email })
      return res.status(429).json({
        success: false,
        code: "OTP_LOCKED",
        message: "Too many incorrect attempts. Please request a new code.",
      })
    }

    const valid = await bcrypt.compare(otp, otpDoc.otpHash)
    if (!valid) {
      otpDoc.attempts += 1
      await otpDoc.save()
      const left = OTP_MAX_ATTEMPTS - otpDoc.attempts
      return res.status(400).json({
        success: false,
        code: "OTP_INVALID",
        message:
          left > 0
            ? `Incorrect code. ${left} attempt${left === 1 ? "" : "s"} left.`
            : "Too many incorrect attempts. Please request a new code.",
        attemptsLeft: left,
      })
    }

    const hashedPassword = await bcrypt.hash(password, 10)
    const profileDetails = await Profile.create({
      gender: null,
      dateOfBirth: null,
      about: null,
      contactNumber: null,
    })
    const user = await User.create({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email,
      password: hashedPassword,
      accountType,
      approved: true,
      additionalDetails: profileDetails._id,
      image: "",
    })

    await OTP.deleteMany({ email })

    // Log the user straight in after verification - one less step
    const token = signToken(user)
    const populated = await User.findById(user._id)
      .populate("additionalDetails")
      .select("-password -token -resetPasswordExpires")

    return res.status(201).json({
      success: true,
      token,
      user: populated,
      message: "Account created successfully",
    })
  } catch (error) {
    console.error("signup error:", error)
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      })
    }
    return res.status(500).json({
      success: false,
      message: "User cannot be registered. Please try again.",
    })
  }
}

// POST /auth/login
exports.login = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email)
    const { password } = req.body

    if (!email || !password) {
      return res
        .status(400)
        .json({ success: false, message: "Email and password are required" })
    }

    const user = await User.findOne({ email }).populate("additionalDetails")
    // Same message for both cases so emails can't be enumerated
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res
        .status(401)
        .json({ success: false, message: "Incorrect email or password" })
    }

    const token = signToken(user)
    const safeUser = user.toObject()
    delete safeUser.password
    delete safeUser.token
    delete safeUser.resetPasswordExpires

    res
      .cookie("token", token, {
        expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      })
      .status(200)
      .json({ success: true, token, user: safeUser, message: "Login successful" })
  } catch (error) {
    console.error("login error:", error)
    return res
      .status(500)
      .json({ success: false, message: "Login failed. Please try again." })
  }
}

// POST /auth/changepassword
exports.changePassword = async (req, res) => {
  try {
    const userDetails = await User.findById(req.user.id)
    const { oldPassword, newPassword } = req.body

    if (!oldPassword || !newPassword) {
      return res
        .status(400)
        .json({ success: false, message: "Both passwords are required" })
    }
    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 8 characters",
      })
    }
    if (!(await bcrypt.compare(oldPassword, userDetails.password))) {
      return res
        .status(401)
        .json({ success: false, message: "Current password is incorrect" })
    }

    userDetails.password = await bcrypt.hash(newPassword, 10)
    await userDetails.save()

    // Notification email is best-effort; the password change already succeeded
    mailSender(
      userDetails.email,
      "Your SkillBridge password was changed",
      passwordUpdated(
        userDetails.email,
        `${userDetails.firstName} ${userDetails.lastName}`
      )
    ).catch(() => {})

    return res
      .status(200)
      .json({ success: true, message: "Password updated successfully" })
  } catch (error) {
    console.error("changePassword error:", error)
    return res
      .status(500)
      .json({ success: false, message: "Error occurred while updating password" })
  }
}
