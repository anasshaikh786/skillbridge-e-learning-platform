const Course = require("../models/Course")
const Category = require("../models/Category")
const Section = require("../models/Section")
const SubSection = require("../models/Subsection")
const User = require("../models/User")
const CourseProgress = require("../models/CourseProgress")
const RatingAndReview = require("../models/RatingandReview")
const KnowledgeChunk = require("../models/KnowledgeChunk")
const { uploadImageToCloudinary } = require("../utils/imageUploader")
const { convertSecondsToDuration } = require("../utils/secToDuration")
const { loadOwnedCourse, totalSeconds } = require("../utils/courseAccess")
const { cardQuery } = require("./Category")

const LEVELS = ["Beginner", "Intermediate", "Advanced", "All Levels"]

const parseList = (value) => {
  if (Array.isArray(value)) return value
  if (!value) return []
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return String(value)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
  }
}

// Guarantee array fields exist even for legacy/partial documents
const normalizeCourse = (c) => ({
  ...c,
  tag: c.tag || [],
  instructions: c.instructions || [],
  studentsEnroled: c.studentsEnroled || [],
  ratingAndReviews: (c.ratingAndReviews || []).filter(Boolean),
  courseContent: (c.courseContent || []).filter(Boolean).map((s) => ({
    ...s,
    subSection: (s.subSection || []).filter(Boolean),
  })),
})

const populateFull = (query, { hideVideos = false } = {}) =>
  query
    .populate({
      path: "instructor",
      select: "firstName lastName image additionalDetails",
      populate: { path: "additionalDetails", select: "about" },
    })
    .populate("category", "name")
    .populate({
      path: "ratingAndReviews",
      populate: { path: "user", select: "firstName lastName image" },
    })
    .populate({
      path: "courseContent",
      populate: {
        path: "subSection",
        // Public course pages must not leak paid video URLs or notes
        select: hideVideos ? "-videoUrl -notes" : "",
      },
    })

// POST /course/createCourse
exports.createCourse = async (req, res) => {
  try {
    const userId = req.user.id
    const {
      courseName,
      courseDescription,
      whatYouWillLearn,
      category,
      level,
      language,
    } = req.body
    let { status } = req.body
    const price = Number(req.body.price)
    const tag = parseList(req.body.tag)
    const instructions = parseList(req.body.instructions)
    const thumbnail = req.files?.thumbnailImage

    // Note: price 0 is valid (free course) - the old `!price` check rejected it
    if (
      !courseName?.trim() ||
      !courseDescription?.trim() ||
      !whatYouWillLearn?.trim() ||
      Number.isNaN(price) ||
      price < 0 ||
      !tag.length ||
      !thumbnail ||
      !category
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Please fill all required fields (name, description, benefits, price, tags, category and thumbnail)",
      })
    }
    if (status !== "Published") status = "Draft"

    const categoryDetails = await Category.findById(category)
    if (!categoryDetails) {
      return res
        .status(404)
        .json({ success: false, message: "Category not found" })
    }

    const thumbnailImage = await uploadImageToCloudinary(
      thumbnail,
      process.env.FOLDER_NAME
    )

    const newCourse = await Course.create({
      courseName: courseName.trim(),
      courseDescription,
      instructor: userId,
      whatYouWillLearn,
      price,
      tag,
      category: categoryDetails._id,
      thumbnail: thumbnailImage.secure_url,
      status,
      instructions,
      level: LEVELS.includes(level) ? level : "All Levels",
      language: language || "English",
    })

    await Promise.all([
      User.findByIdAndUpdate(userId, { $push: { courses: newCourse._id } }),
      Category.findByIdAndUpdate(category, {
        $addToSet: { courses: newCourse._id },
      }),
    ])

    return res.status(201).json({
      success: true,
      data: await populateFull(Course.findById(newCourse._id)),
      message: "Course created successfully",
    })
  } catch (error) {
    console.error("createCourse error:", error)
    return res.status(500).json({
      success: false,
      message: "Failed to create course",
      error: error.message,
    })
  }
}

// POST /course/editCourse
const EDITABLE_FIELDS = [
  "courseName",
  "courseDescription",
  "whatYouWillLearn",
  "price",
  "tag",
  "instructions",
  "status",
  "category",
  "level",
  "language",
]

exports.editCourse = async (req, res) => {
  try {
    const { courseId } = req.body
    const course = await loadOwnedCourse(req, res, courseId)
    if (!course) return

    if (req.files?.thumbnailImage) {
      const thumbnailImage = await uploadImageToCloudinary(
        req.files.thumbnailImage,
        process.env.FOLDER_NAME
      )
      course.thumbnail = thumbnailImage.secure_url
    }

    const previousCategory = course.category?.toString()

    // Whitelist: never let a client overwrite instructor, studentsEnroled, etc.
    for (const key of EDITABLE_FIELDS) {
      if (req.body[key] === undefined) continue
      if (key === "tag" || key === "instructions") {
        course[key] = parseList(req.body[key])
      } else if (key === "price") {
        const price = Number(req.body.price)
        if (!Number.isNaN(price) && price >= 0) course.price = price
      } else if (key === "status") {
        course.status = req.body.status === "Published" ? "Published" : "Draft"
      } else if (key === "level") {
        if (LEVELS.includes(req.body.level)) course.level = req.body.level
      } else {
        course[key] = req.body[key]
      }
    }

    if (course.status === "Published") {
      const lectureCount = await Section.aggregate([
        { $match: { _id: { $in: course.courseContent } } },
        { $project: { n: { $size: "$subSection" } } },
        { $group: { _id: null, total: { $sum: "$n" } } },
      ])
      if (!lectureCount[0]?.total) {
        return res.status(400).json({
          success: false,
          message: "Add at least one lecture before publishing",
        })
      }
    }

    await course.save()

    // Keep the category -> courses index in sync when the category changes
    const nextCategory = course.category?.toString()
    if (previousCategory !== nextCategory) {
      await Promise.all([
        previousCategory &&
          Category.findByIdAndUpdate(previousCategory, {
            $pull: { courses: course._id },
          }),
        nextCategory &&
          Category.findByIdAndUpdate(nextCategory, {
            $addToSet: { courses: course._id },
          }),
      ])
    }

    return res.json({
      success: true,
      message: "Course updated successfully",
      data: await populateFull(Course.findById(course._id)),
    })
  } catch (error) {
    console.error("editCourse error:", error)
    return res.status(500).json({
      success: false,
      message: "Could not update course",
      error: error.message,
    })
  }
}

// GET /course/getAllCourses?search=&category=&level=&price=free|paid&sort=popular|newest|rating|price-asc|price-desc
exports.getAllCourses = async (req, res) => {
  try {
    const { search, category, level, price, sort = "popular" } = req.query
    const filter = {}
    if (category) filter.category = category
    if (level && LEVELS.includes(level)) filter.level = level
    if (price === "free") filter.price = 0
    if (price === "paid") filter.price = { $gt: 0 }
    if (search?.trim()) {
      const re = new RegExp(
        search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      )
      filter.$or = [{ courseName: re }, { courseDescription: re }, { tag: re }]
    }

    const courses = await cardQuery(filter)
    const avg = (c) =>
      c.ratingAndReviews?.length
        ? c.ratingAndReviews.reduce((a, r) => a + r.rating, 0) /
          c.ratingAndReviews.length
        : 0
    const sorters = {
      popular: (a, b) =>
        (b.studentsEnroled?.length || 0) - (a.studentsEnroled?.length || 0),
      newest: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
      rating: (a, b) => avg(b) - avg(a),
      "price-asc": (a, b) => a.price - b.price,
      "price-desc": (a, b) => b.price - a.price,
    }
    courses.sort(sorters[sort] || sorters.popular)

    return res.status(200).json({ success: true, data: courses })
  } catch (error) {
    console.error("getAllCourses error:", error)
    return res.status(500).json({
      success: false,
      message: "Can't fetch course data",
      error: error.message,
    })
  }
}

// POST /course/getCourseDetails (public)
exports.getCourseDetails = async (req, res) => {
  try {
    const { courseId } = req.body
    const found = await populateFull(Course.findById(courseId), {
      hideVideos: true,
    }).lean()
    const courseDetails = found && normalizeCourse(found)

    if (!courseDetails) {
      return res
        .status(404)
        .json({ success: false, message: "Course not found" })
    }
    // Drafts are only visible to their instructor (via getFullCourseDetails)
    if (courseDetails.status !== "Published") {
      return res
        .status(404)
        .json({ success: false, message: "This course is not published yet" })
    }

    return res.status(200).json({
      success: true,
      data: {
        courseDetails,
        totalDuration: convertSecondsToDuration(
          totalSeconds(courseDetails.courseContent)
        ),
      },
    })
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message })
  }
}

// POST /course/getFullCourseDetails (enrolled students + owning instructor)
exports.getFullCourseDetails = async (req, res) => {
  try {
    const { courseId } = req.body
    const userId = req.user.id
    const found = await populateFull(Course.findById(courseId)).lean()
    const courseDetails = found && normalizeCourse(found)

    if (!courseDetails) {
      return res
        .status(404)
        .json({ success: false, message: "Course not found" })
    }

    const isOwner = courseDetails.instructor?._id?.toString() === userId
    const isEnrolled = (courseDetails.studentsEnroled || []).some(
      (id) => id.toString() === userId
    )
    if (!isOwner && !isEnrolled) {
      return res.status(403).json({
        success: false,
        message: "Enroll in this course to access its content",
      })
    }

    const progress = await CourseProgress.findOne({
      courseID: courseId,
      userId,
    }).lean()

    return res.status(200).json({
      success: true,
      data: {
        courseDetails,
        totalDuration: convertSecondsToDuration(
          totalSeconds(courseDetails.courseContent)
        ),
        completedVideos: progress?.completedVideos || [],
      },
    })
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message })
  }
}

// GET /course/getInstructorCourses
exports.getInstructorCourses = async (req, res) => {
  try {
    const instructorCourses = await Course.find({ instructor: req.user.id })
      .populate({ path: "courseContent", populate: { path: "subSection" } })
      .populate("ratingAndReviews", "rating")
      .populate("category", "name")
      .sort({ createdAt: -1 })
      .lean()

    const data = instructorCourses.map((course) => ({
      ...course,
      totalDuration: convertSecondsToDuration(
        totalSeconds(course.courseContent)
      ),
      lectureCount: course.courseContent.reduce(
        (n, s) => n + (s.subSection?.length || 0),
        0
      ),
    }))

    return res.status(200).json({ success: true, data })
  } catch (error) {
    console.error(error)
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve instructor courses",
      error: error.message,
    })
  }
}

// DELETE /course/deleteCourse  (was previously unauthenticated!)
exports.deleteCourse = async (req, res) => {
  try {
    const { courseId } = req.body
    const course = await loadOwnedCourse(req, res, courseId)
    if (!course) return

    const sections = await Section.find({ _id: { $in: course.courseContent } })
    const subSectionIds = sections.flatMap((s) => s.subSection)

    await Promise.all([
      User.updateMany(
        { _id: { $in: course.studentsEnroled } },
        { $pull: { courses: courseId, wishlist: courseId } }
      ),
      User.findByIdAndUpdate(course.instructor, {
        $pull: { courses: courseId },
      }),
      User.updateMany({ wishlist: courseId }, { $pull: { wishlist: courseId } }),
      Category.updateMany({ courses: courseId }, { $pull: { courses: courseId } }),
      SubSection.deleteMany({ _id: { $in: subSectionIds } }),
      Section.deleteMany({ _id: { $in: course.courseContent } }),
      RatingAndReview.deleteMany({ course: courseId }),
      CourseProgress.deleteMany({ courseID: courseId }),
      KnowledgeChunk.deleteMany({ course: courseId }),
    ])
    await Course.findByIdAndDelete(courseId)

    return res
      .status(200)
      .json({ success: true, message: "Course deleted successfully" })
  } catch (error) {
    console.error(error)
    return res
      .status(500)
      .json({ success: false, message: "Server error", error: error.message })
  }
}
