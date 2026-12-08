/**
 * Finds the parts of a course that relate to a student's question, so we can
 * send them to Claude along with the question.
 *
 * It uses simple keyword matching:
 *   1. Turn the course into a list of lectures (title, description and notes).
 *   2. Pull the keywords out of the question (ignoring common words like "the").
 *   3. Give each lecture one point for every keyword it contains.
 *   4. Return the lectures with the most points.
 */
const Course = require("../../models/Course")
// Registered for the populate() calls below
require("../../models/Category")
require("../../models/Section")
require("../../models/Subsection")
require("../../models/User")
require("../../models/RatingandReview")

const COMMON_WORDS = new Set(
  `the and are for from has have how its into this that than then there these they
   what when where which who why will with you your about also any just not can does
   was were been should would could explain tell please me my is it in on of to do`.split(/\s+/)
)

// Max characters of notes we send per lecture, so the prompt stays small
const MAX_NOTES_CHARS = 2000

/** "How does useEffect work?" -> ["useeffect", "work"] */
function getKeywords(text) {
  const words = String(text || "")
    .toLowerCase()
    .split(/[^a-z0-9+#]+/)
    .filter((w) => w.length > 2 && !COMMON_WORDS.has(w))
  return [...new Set(words)]
}

/** Number of keywords that appear in the text. */
function scoreText(keywords, text) {
  const lower = String(text || "").toLowerCase()
  return keywords.filter((word) => lower.includes(word)).length
}

/** Short summary of the whole course: name, description and list of lectures. */
function getCourseOverview(course) {
  const sections = (course.courseContent || []).filter(Boolean)
  const curriculum = sections
    .map((s) => `${s.sectionName}: ${(s.subSection || []).filter(Boolean).map((l) => l.title).join(", ")}`)
    .join("\n")
  return [
    `Course: ${course.courseName}`,
    `Description: ${course.courseDescription || ""}`,
    `What you will learn: ${course.whatYouWillLearn || ""}`,
    `Curriculum:\n${curriculum}`,
  ].join("\n")
}

/** Flatten a course into a simple list of lectures. */
function getCourseLectures(course) {
  const lectures = []
  for (const section of (course.courseContent || []).filter(Boolean)) {
    for (const lecture of (section.subSection || []).filter(Boolean)) {
      lectures.push({
        lectureId: lecture._id.toString(),
        title: lecture.title,
        sectionName: section.sectionName,
        text: [
          `Lecture: ${lecture.title}`,
          lecture.description || "",
          String(lecture.notes || "").slice(0, MAX_NOTES_CHARS),
        ].join("\n"),
      })
    }
  }
  return lectures
}

/**
 * Load a course and pick the lectures that best match the question.
 * The lecture the student is watching right now gets one bonus point.
 */
async function findRelevantLectures(courseId, question, { limit = 5, currentLectureId } = {}) {
  const course = await Course.findById(courseId)
    .populate({ path: "courseContent", populate: { path: "subSection" } })
    .lean()
  if (!course) return { course: null, overview: "", lectures: [] }

  const keywords = getKeywords(question)
  const lectures = getCourseLectures(course)
    .map((lecture) => {
      let score = scoreText(keywords, lecture.text)
      if (lecture.lectureId === String(currentLectureId)) score += 1
      return { ...lecture, score }
    })
    .filter((lecture) => lecture.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)

  return { course, overview: getCourseOverview(course), lectures }
}

/** Published courses that best match what a visitor is asking for (course advisor). */
async function findMatchingCourses(question, { limit = 8 } = {}) {
  const courses = await Course.find({ status: "Published" })
    .select("courseName courseDescription whatYouWillLearn tag level price category studentsEnroled ratingAndReviews thumbnail instructor")
    .populate("category", "name")
    .populate("instructor", "firstName lastName")
    .populate("ratingAndReviews", "rating")
    .lean()

  const keywords = getKeywords(question)
  return courses
    .map((c) => ({
      course: c,
      score: scoreText(
        keywords,
        [c.courseName, c.category?.name, c.level, (c.tag || []).join(" "), c.courseDescription].join(" ")
      ),
      students: c.studentsEnroled?.length || 0,
    }))
    // Best match first; when tied, the more popular course first
    .sort((a, b) => b.score - a.score || b.students - a.students)
    .slice(0, limit)
    .map((r) => r.course)
}

module.exports = {
  getKeywords,
  scoreText,
  getCourseOverview,
  getCourseLectures,
  findRelevantLectures,
  findMatchingCourses,
}
