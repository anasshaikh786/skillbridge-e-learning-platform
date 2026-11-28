const Course = require("../models/Course")
const Section = require("../models/Section")
const CourseProgress = require("../models/CourseProgress")

// POST /course/updateCourseProgress { courseId, subsectionId }
exports.updateCourseProgress = async (req, res) => {
  try {
    const { courseId, subsectionId } = req.body
    const userId = req.user.id

    const course = await Course.findOne({ _id: courseId, studentsEnroled: userId })
      .select("courseContent")
    if (!course) {
      return res
        .status(403)
        .json({ success: false, message: "You are not enrolled in this course" })
    }
    // The lecture must belong to this course
    const belongs = await Section.exists({
      _id: { $in: course.courseContent },
      subSection: subsectionId,
    })
    if (!belongs) {
      return res
        .status(404)
        .json({ success: false, message: "Lecture not found in this course" })
    }

    const progress = await CourseProgress.findOneAndUpdate(
      { courseID: courseId, userId },
      { $addToSet: { completedVideos: subsectionId } },
      { new: true, upsert: true }
    )

    return res.status(200).json({
      success: true,
      message: "Lecture marked as complete",
      completedVideos: progress.completedVideos,
    })
  } catch (error) {
    console.error(error)
    return res
      .status(500)
      .json({ success: false, message: "Could not update progress" })
  }
}
