const Category = require("../models/Category")
const Course = require("../models/Course")

// Fields a course card needs - keeps catalog payloads small
const CARD_FIELDS =
  "courseName courseDescription thumbnail price instructor ratingAndReviews studentsEnroled category tag level createdAt"

const cardQuery = (filter) =>
  Course.find({ ...filter, status: "Published" })
    .select(CARD_FIELDS)
    .populate("instructor", "firstName lastName image")
    .populate("ratingAndReviews", "rating")
    .populate("category", "name")
    .lean()

exports.CARD_FIELDS = CARD_FIELDS
exports.cardQuery = cardQuery

exports.createCategory = async (req, res) => {
  try {
    const { name, description } = req.body
    if (!name) {
      return res
        .status(400)
        .json({ success: false, message: "Category name is required" })
    }
    const category = await Category.create({ name, description })
    return res
      .status(201)
      .json({ success: true, data: category, message: "Category created" })
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message })
  }
}

// Every category plus how many *published* courses it has
exports.showAllCategories = async (req, res) => {
  try {
    const [categories, counts] = await Promise.all([
      Category.find().select("name description").lean(),
      Course.aggregate([
        { $match: { status: "Published", category: { $ne: null } } },
        { $group: { _id: "$category", count: { $sum: 1 } } },
      ]),
    ])
    const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]))
    const data = categories
      .map((c) => ({ ...c, courseCount: countMap.get(c._id.toString()) || 0 }))
      .sort((a, b) => b.courseCount - a.courseCount || a.name.localeCompare(b.name))

    return res.status(200).json({ success: true, data })
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message })
  }
}

const popularity = (a, b) =>
  (b.studentsEnroled?.length || 0) - (a.studentsEnroled?.length || 0)

// Catalog page for one category. Never 404s on "no courses" - an empty
// category is a valid state the UI renders as an empty state.
exports.categoryPageDetails = async (req, res) => {
  try {
    const { categoryId } = req.body
    const selectedCategory = await Category.findById(categoryId)
      .select("name description")
      .lean()
    if (!selectedCategory) {
      return res
        .status(404)
        .json({ success: false, message: "Category not found" })
    }

    const [selectedCourses, otherCourses] = await Promise.all([
      cardQuery({ category: categoryId }),
      cardQuery({ category: { $ne: categoryId } }),
    ])

    // Pick the other category with the most published courses
    const byCategory = new Map()
    otherCourses.forEach((course) => {
      const key = course.category?._id?.toString()
      if (!key) return
      if (!byCategory.has(key))
        byCategory.set(key, { ...course.category, courses: [] })
      byCategory.get(key).courses.push(course)
    })
    const differentCategory =
      [...byCategory.values()].sort((a, b) => b.courses.length - a.courses.length)[0] ||
      null

    const mostSellingCourses = [...selectedCourses, ...otherCourses]
      .sort(popularity)
      .slice(0, 8)

    return res.status(200).json({
      success: true,
      data: {
        selectedCategory: {
          ...selectedCategory,
          courses: [...selectedCourses].sort(popularity),
        },
        differentCategory,
        mostSellingCourses,
      },
    })
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Could not load catalog",
      error: error.message,
    })
  }
}
