const Profile = require("../models/Profile")
const CourseProgress = require("../models/CourseProgress")
const Course = require("../models/Course")
const User = require("../models/User")
const RatingAndReview = require("../models/RatingandReview")
const { uploadImageToCloudinary } = require("../utils/imageUploader")
const { convertSecondsToDuration } = require("../utils/secToDuration")
const { totalSeconds } = require("../utils/courseAccess")

const SAFE_USER = "-password -token -resetPasswordExpires"

const loadUser = (id) =>
  User.findById(id).select(SAFE_USER).populate("additionalDetails")

// PUT /profile/updateProfile
exports.updateProfile = async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      dateOfBirth = "",
      about = "",
      contactNumber = "",
      gender = "",
    } = req.body
    const user = await User.findById(req.user.id)

    if (firstName?.trim()) user.firstName = firstName.trim()
    if (lastName?.trim()) user.lastName = lastName.trim()
    await user.save()

    const digits = String(contactNumber).replace(/\D/g, "")
    await Profile.findByIdAndUpdate(user.additionalDetails, {
      dateOfBirth,
      about,
      gender,
      contactNumber: digits ? Number(digits) : null,
    })

    return res.json({
      success: true,
      message: "Profile updated successfully",
      updatedUserDetails: await loadUser(req.user.id),
    })
  } catch (error) {
    console.error(error)
    return res.status(500).json({ success: false, message: error.message })
  }
}

// DELETE /profile/deleteProfile
exports.deleteAccount = async (req, res) => {
  try {
    const id = req.user.id
    const user = await User.findById(id)
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" })
    }
    if (user.accountType === "Instructor") {
      const published = await Course.countDocuments({
        instructor: id,
        studentsEnroled: { $exists: true, $ne: [] },
      })
      if (published > 0) {
        return res.status(400).json({
          success: false,
          message:
            "You have courses with enrolled students. Please contact support to transfer or archive them first.",
        })
      }
    }

    await Promise.all([
      Profile.findByIdAndDelete(user.additionalDetails),
      Course.updateMany({ studentsEnroled: id }, { $pull: { studentsEnroled: id } }),
      CourseProgress.deleteMany({ userId: id }),
    ])
    await User.findByIdAndDelete(id)

    return res
      .status(200)
      .json({ success: true, message: "Account deleted successfully" })
  } catch (error) {
    console.error(error)
    return res
      .status(500)
      .json({ success: false, message: "Account could not be deleted" })
  }
}

// GET /profile/getUserDetails
exports.getAllUserDetails = async (req, res) => {
  try {
    const userDetails = await loadUser(req.user.id)
    return res.status(200).json({ success: true, data: userDetails })
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message })
  }
}

// PUT /profile/updateDisplayPicture
exports.updateDisplayPicture = async (req, res) => {
  try {
    const displayPicture = req.files?.displayPicture
    if (!displayPicture) {
      return res
        .status(400)
        .json({ success: false, message: "Please choose an image" })
    }
    const image = await uploadImageToCloudinary(
      displayPicture,
      process.env.FOLDER_NAME,
      1000,
      1000
    )
    await User.findByIdAndUpdate(req.user.id, { image: image.secure_url })
    return res.send({
      success: true,
      message: "Image updated successfully",
      data: await loadUser(req.user.id),
    })
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message })
  }
}

// GET /profile/getEnrolledCourses
exports.getEnrolledCourses = async (req, res) => {
  try {
    const userId = req.user.id
    const user = await User.findById(userId)
      .populate({
        path: "courses",
        populate: [
          { path: "courseContent", populate: { path: "subSection", select: "-videoUrl -notes" } },
          { path: "instructor", select: "firstName lastName" },
        ],
      })
      .lean()

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" })
    }

    const progressDocs = await CourseProgress.find({ userId }).lean()
    const progressMap = new Map(
      progressDocs.map((p) => [p.courseID?.toString(), p.completedVideos.length])
    )

    const courses = (user.courses || []).filter(Boolean).map((course) => {
      const lectures = course.courseContent.reduce(
        (n, s) => n + (s.subSection?.length || 0),
        0
      )
      const completed = progressMap.get(course._id.toString()) || 0
      return {
        ...course,
        totalDuration: convertSecondsToDuration(totalSeconds(course.courseContent)),
        totalLectures: lectures,
        completedLectures: completed,
        progressPercentage: lectures
          ? Math.round((completed / lectures) * 10000) / 100
          : 0,
      }
    })

    return res.status(200).json({ success: true, data: courses })
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message })
  }
}

// GET /profile/instructorDashboard
exports.instructorDashboard = async (req, res) => {
  try {
    const courses = await Course.find({ instructor: req.user.id })
      .select("courseName courseDescription price studentsEnroled status thumbnail createdAt")
      .lean()
    const ratings = await RatingAndReview.aggregate([
      { $match: { course: { $in: courses.map((c) => c._id) } } },
      { $group: { _id: "$course", avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ])
    const ratingMap = new Map(ratings.map((r) => [r._id.toString(), r]))

    const courseData = courses.map((course) => {
      const totalStudentsEnrolled = course.studentsEnroled.length
      const r = ratingMap.get(course._id.toString())
      return {
        _id: course._id,
        courseName: course.courseName,
        courseDescription: course.courseDescription,
        thumbnail: course.thumbnail,
        status: course.status,
        price: course.price,
        createdAt: course.createdAt,
        totalStudentsEnrolled,
        totalAmountGenerated: totalStudentsEnrolled * (course.price || 0),
        avgRating: r ? Math.round(r.avg * 10) / 10 : 0,
        reviewCount: r?.count || 0,
      }
    })

    return res.status(200).json({ success: true, courses: courseData })
  } catch (error) {
    console.error(error)
    return res.status(500).json({ success: false, message: "Server error" })
  }
}

// ----- Wishlist (students) -----

// GET /profile/wishlist
exports.getWishlist = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .populate({
        path: "wishlist",
        match: { status: "Published" },
        select: "courseName courseDescription thumbnail price instructor ratingAndReviews studentsEnroled level",
        populate: [
          { path: "instructor", select: "firstName lastName image" },
          { path: "ratingAndReviews", select: "rating" },
        ],
      })
      .lean()
    return res.json({ success: true, data: (user?.wishlist || []).filter(Boolean) })
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message })
  }
}

// POST /profile/wishlist/toggle { courseId }
exports.toggleWishlist = async (req, res) => {
  try {
    const { courseId } = req.body
    if (!(await Course.exists({ _id: courseId }))) {
      return res.status(404).json({ success: false, message: "Course not found" })
    }
    const user = await User.findById(req.user.id).select("wishlist")
    const has = user.wishlist.some((id) => id.toString() === courseId)
    if (has) user.wishlist.pull(courseId)
    else user.wishlist.addToSet(courseId)
    await user.save()
    return res.json({
      success: true,
      wishlisted: !has,
      wishlist: user.wishlist,
      message: has ? "Removed from wishlist" : "Added to wishlist",
    })
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message })
  }
}
