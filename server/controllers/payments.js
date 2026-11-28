const crypto = require("crypto")
const Course = require("../models/Course")
const User = require("../models/User")
const CourseProgress = require("../models/CourseProgress")
const mailSender = require("../utils/mailSender")
const {
  courseEnrollmentEmail,
} = require("../mail/templates/courseEnrollmentEmail")
const { paymentSuccessEmail } = require("../mail/templates/paymentSuccessEmail")

const razorpayConfigured = () =>
  Boolean(process.env.RAZORPAY_KEY && process.env.RAZORPAY_SECRET)

// Explicit opt-in for portfolio demos: lets anyone "buy" without a real
// payment. Never enable on a deployment that sells real courses.
const demoMode = () => process.env.PAYMENT_MODE === "demo"

const getInstance = () => {
  const Razorpay = require("razorpay")
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY,
    key_secret: process.env.RAZORPAY_SECRET,
  })
}

// Validates the cart and returns { courses, total } or an error message
async function validateCart(courseIds, userId) {
  if (!Array.isArray(courseIds) || courseIds.length === 0) {
    return { error: "Please provide at least one course" }
  }
  const uniqueIds = [...new Set(courseIds.map(String))]
  const courses = await Course.find({ _id: { $in: uniqueIds }, status: "Published" })
  if (courses.length !== uniqueIds.length) {
    return { error: "One or more courses are unavailable" }
  }
  const already = courses.find((c) =>
    c.studentsEnroled.some((id) => id.toString() === userId)
  )
  if (already) {
    return { error: `You're already enrolled in "${already.courseName}"` }
  }
  const total = courses.reduce((sum, c) => sum + (c.price || 0), 0)
  return { courses, total }
}

// Idempotent enrollment: safe to call twice for the same user/course
async function enrollStudent(courseIds, userId) {
  const student = await User.findById(userId)
  const enrolledNames = []

  for (const courseId of courseIds) {
    const course = await Course.findOneAndUpdate(
      { _id: courseId },
      { $addToSet: { studentsEnroled: userId } },
      { new: true }
    )
    if (!course) continue

    let progress = await CourseProgress.findOne({ courseID: courseId, userId })
    if (!progress) {
      progress = await CourseProgress.create({
        courseID: courseId,
        userId,
        completedVideos: [],
      })
    }
    await User.findByIdAndUpdate(userId, {
      $addToSet: { courses: courseId, courseProgress: progress._id },
      $pull: { wishlist: courseId },
    })
    enrolledNames.push(course.courseName)

    // Emails are best-effort: enrollment must not fail because SMTP did
    mailSender(
      student.email,
      `You're enrolled in ${course.courseName}`,
      courseEnrollmentEmail(
        course.courseName,
        `${student.firstName} ${student.lastName}`
      )
    ).catch(() => {})
  }
  return enrolledNames
}

// POST /payment/capturePayment
exports.capturePayment = async (req, res) => {
  try {
    const { courses } = req.body
    const userId = req.user.id
    const cart = await validateCart(courses, userId)
    if (cart.error) {
      return res.status(400).json({ success: false, message: cart.error })
    }

    // Free courses (or demo mode) enroll immediately - no payment gateway needed
    if (cart.total === 0 || demoMode()) {
      const enrolled = await enrollStudent(
        cart.courses.map((c) => c._id),
        userId
      )
      return res.json({
        success: true,
        enrolled: true,
        message:
          cart.total === 0
            ? "Enrolled successfully"
            : "Demo mode: enrolled without payment",
        courses: enrolled,
      })
    }

    if (!razorpayConfigured()) {
      return res.status(503).json({
        success: false,
        message: "Payments are not configured on this server yet",
      })
    }

    const order = await getInstance().orders.create({
      amount: Math.round(cart.total * 100),
      currency: "INR",
      receipt: `rcpt_${Date.now()}`,
      notes: { userId, courses: cart.courses.map((c) => c._id).join(",") },
    })

    return res.json({
      success: true,
      enrolled: false,
      data: order,
      key: process.env.RAZORPAY_KEY,
    })
  } catch (error) {
    console.error("capturePayment error:", error)
    return res
      .status(500)
      .json({ success: false, message: "Could not initiate order" })
  }
}

// POST /payment/verifyPayment
exports.verifyPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      courses,
    } = req.body || {}
    const userId = req.user.id

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !courses?.length) {
      return res
        .status(400)
        .json({ success: false, message: "Missing payment details" })
    }

    const expected = crypto
      .createHmac("sha256", process.env.RAZORPAY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex")

    const valid =
      expected.length === razorpay_signature.length &&
      crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(razorpay_signature))
    if (!valid) {
      return res
        .status(400)
        .json({ success: false, message: "Payment verification failed" })
    }

    // Enroll only in the courses this order was created for
    const order = await getInstance().orders.fetch(razorpay_order_id)
    const orderCourses = String(order?.notes?.courses || "")
      .split(",")
      .filter(Boolean)
    if (order?.notes?.userId !== userId || !orderCourses.length) {
      return res
        .status(400)
        .json({ success: false, message: "Order does not match this account" })
    }

    await enrollStudent(orderCourses, userId)
    return res.status(200).json({ success: true, message: "Payment verified" })
  } catch (error) {
    console.error("verifyPayment error:", error)
    return res
      .status(500)
      .json({ success: false, message: "Could not verify payment" })
  }
}

// POST /payment/sendPaymentSuccessEmail
exports.sendPaymentSuccessEmail = async (req, res) => {
  const { orderId, paymentId, amount } = req.body
  if (!orderId || !paymentId || !amount) {
    return res
      .status(400)
      .json({ success: false, message: "Please provide all the details" })
  }
  try {
    const student = await User.findById(req.user.id)
    await mailSender(
      student.email,
      "Payment received",
      paymentSuccessEmail(
        `${student.firstName} ${student.lastName}`,
        amount / 100,
        orderId,
        paymentId
      )
    )
    return res.json({ success: true, message: "Email sent" })
  } catch (error) {
    // Previously this endpoint never responded on success, hanging the request
    return res
      .status(200)
      .json({ success: false, message: "Could not send email" })
  }
}
