const Section = require("../models/Section")
const SubSection = require("../models/Subsection")
const { uploadImageToCloudinary } = require("../utils/imageUploader")
const { loadOwnedCourseBySection } = require("../utils/courseAccess")
const { fullCourse } = require("./Section")

const uploadVideo = async (video) => {
  const details = await uploadImageToCloudinary(video, process.env.FOLDER_NAME)
  return {
    videoUrl: details.secure_url,
    timeDuration: `${Math.round(details.duration || 0)}`,
  }
}

// POST /course/addSubSection
exports.createSubSection = async (req, res) => {
  try {
    const { sectionId, title, description, notes = "" } = req.body
    const video = req.files?.video

    if (!sectionId || !title?.trim() || !description?.trim() || !video) {
      return res.status(400).json({
        success: false,
        message: "Title, description and a video are required",
      })
    }
    const course = await loadOwnedCourseBySection(req, res, sectionId)
    if (!course) return

    const { videoUrl, timeDuration } = await uploadVideo(video)
    const subSection = await SubSection.create({
      title: title.trim(),
      description,
      notes,
      videoUrl,
      timeDuration,
    })
    await Section.findByIdAndUpdate(sectionId, {
      $push: { subSection: subSection._id },
    })

    return res.status(201).json({
      success: true,
      message: "Lecture added",
      data: await fullCourse(course._id),
    })
  } catch (error) {
    console.error("createSubSection error:", error)
    return res.status(500).json({
      success: false,
      message: "Could not add lecture",
      error: error.message,
    })
  }
}

// POST /course/updateSubSection
exports.updateSubSection = async (req, res) => {
  try {
    const { sectionId, subSectionId, title, description, notes } = req.body
    const course = await loadOwnedCourseBySection(req, res, sectionId)
    if (!course) return

    const subSection = await SubSection.findById(subSectionId)
    if (!subSection) {
      return res
        .status(404)
        .json({ success: false, message: "Lecture not found" })
    }
    if (title !== undefined) subSection.title = title.trim()
    if (description !== undefined) subSection.description = description
    if (notes !== undefined) subSection.notes = notes
    if (req.files?.video) {
      Object.assign(subSection, await uploadVideo(req.files.video))
    }
    await subSection.save()

    return res.json({
      success: true,
      message: "Lecture updated",
      data: await fullCourse(course._id),
    })
  } catch (error) {
    console.error(error)
    return res
      .status(500)
      .json({ success: false, message: "Could not update lecture" })
  }
}

// POST /course/deleteSubSection
exports.deleteSubSection = async (req, res) => {
  try {
    const { subSectionId, sectionId } = req.body
    const course = await loadOwnedCourseBySection(req, res, sectionId)
    if (!course) return

    await Section.findByIdAndUpdate(sectionId, {
      $pull: { subSection: subSectionId },
    })
    const deleted = await SubSection.findByIdAndDelete(subSectionId)
    if (!deleted) {
      return res
        .status(404)
        .json({ success: false, message: "Lecture not found" })
    }

    return res.json({
      success: true,
      message: "Lecture deleted",
      data: await fullCourse(course._id),
    })
  } catch (error) {
    console.error(error)
    return res
      .status(500)
      .json({ success: false, message: "Could not delete lecture" })
  }
}
