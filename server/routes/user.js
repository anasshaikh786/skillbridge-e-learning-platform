const express = require("express")
const router = express.Router()

const { login, signup, sendotp, changePassword } = require("../controllers/Auth")
const { resetPasswordToken, resetPassword } = require("../controllers/resetPassword")
const { auth } = require("../middleware/auth")
const { otpLimiter, authLimiter } = require("../middleware/rateLimit")

router.post("/login", authLimiter, login)
router.post("/signup", authLimiter, signup)
router.post("/sendotp", otpLimiter, sendotp)
router.post("/changepassword", auth, changePassword)
router.post("/reset-password-token", otpLimiter, resetPasswordToken)
router.post("/reset-password", authLimiter, resetPassword)

module.exports = router
