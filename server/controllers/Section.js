const Section = require("../models/Section")
const Course = require("../models/Course")
const SubSection = require("../models/Subsection")
const { loadOwnedCourse } = require("../utils/courseAccess")

const fullCourse = (courseId) =>
  Course.findById(courseId)
    .populate({ path: "courseContent", populate: { path: "subSection" } })
    .populate("category", "name")

// POST /course/addSection
exports.createSection = async (req, res) => {
  try {
    const { sectionName, courseId } = req.body
    if (!sectionName?.trim()) {
      return res
        .status(400)
        .json({ success: false, message: "Section name is required" })
    }
    const course = await loadOwnedCourse(req, res, courseId)
    if (!course) return

    const newSection = await Section.create({ sectionName: sectionName.trim() })
    course.courseContent.push(newSection._id)
    await course.save()

    return res.status(201).json({
      success: true,
      message: "Section created",
      data: await fullCourse(courseId),
    })
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message })
  }
}

// POST /course/updateSection
exports.updateSection = async (req, res) => {
  try {
    const { sectionName, sectionId, courseId } = req.body
    const course = await loadOwnedCourse(req, res, courseId)
    if (!course) return
    if (!course.courseContent.some((id) => id.toString() === sectionId)) {
      return res
        .status(404)
        .json({ success: false, message: "Section not in this course" })
    }
    await Section.findByIdAndUpdate(sectionId, { sectionName: sectionName?.trim() })
    return res.status(200).json({
      success: true,
      message: "Section updated",
      data: await fullCourse(courseId),
    })
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message })
  }
}

// POST /course/deleteSection
exports.deleteSection = async (req, res) => {
  try {
    const { sectionId, courseId } = req.body
    const course = await loadOwnedCourse(req, res, courseId)
    if (!course) return

    const section = await Section.findById(sectionId)
    if (!section) {
      return res
        .status(404)
        .json({ success: false, message: "Section not found" })
    }
    await SubSection.deleteMany({ _id: { $in: section.subSection } })
    await Section.findByIdAndDelete(sectionId)
    course.courseContent.pull(sectionId)
    await course.save()

    return res.status(200).json({
      success: true,
      message: "Section deleted",
      data: await fullCourse(courseId),
    })
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message })
  }
}

exports.fullCourse = fullCourse
