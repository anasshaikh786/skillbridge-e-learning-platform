const Course = require("../models/Course")
const Section = require("../models/Section")

// Returns the course if req.user owns it; otherwise sends 403/404 and returns null
exports.loadOwnedCourse = async (req, res, courseId) => {
  if (!courseId) {
    res.status(400).json({ success: false, message: "courseId is required" })
    return null
  }
  const course = await Course.findById(courseId)
  if (!course) {
    res.status(404).json({ success: false, message: "Course not found" })
    return null
  }
  if (course.instructor.toString() !== req.user.id) {
    res
      .status(403)
      .json({ success: false, message: "You can only modify your own courses" })
    return null
  }
  return course
}

// Ownership check by section id (for lecture endpoints that only carry sectionId)
exports.loadOwnedCourseBySection = async (req, res, sectionId) => {
  const course = await Course.findOne({ courseContent: sectionId })
  if (!course || !(await Section.exists({ _id: sectionId }))) {
    res.status(404).json({ success: false, message: "Section not found" })
    return null
  }
  if (course.instructor.toString() !== req.user.id) {
    res
      .status(403)
      .json({ success: false, message: "You can only modify your own courses" })
    return null
  }
  return course
}

// Sum lecture durations safely (missing/NaN durations count as 0)
exports.totalSeconds = (courseContent = []) =>
  courseContent.reduce(
    (acc, section) =>
      acc +
      (section.subSection || []).reduce(
        (s, sub) => s + (parseFloat(sub.timeDuration) || 0),
        0
      ),
    0
  )
