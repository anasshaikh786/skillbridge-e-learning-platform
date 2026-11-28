const express = require("express")
const router = express.Router()

const { auth, optionalAuth, isInstructor } = require("../middleware/auth")
const { aiLimiter } = require("../middleware/rateLimit")
const {
  status,
  tutorChat,
  advisorChat,
  generateQuiz,
  courseAssist,
} = require("../controllers/ai")

router.get("/status", status)
// RAG tutor scoped to one course (enrolled students + owning instructor)
router.post("/tutor/:courseId", aiLimiter, auth, tutorChat)
// Public course advisor (RAG over the published catalog)
router.post("/advisor", aiLimiter, optionalAuth, advisorChat)
// Practice quiz generated from course material
router.post("/quiz/:courseId", aiLimiter, auth, generateQuiz)
// Instructor writing assistant for course listings
router.post("/course-assist", aiLimiter, auth, isInstructor, courseAssist)

module.exports = router
