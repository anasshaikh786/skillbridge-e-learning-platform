/**
 * Migrates documents written with an older schema to the current one.
 *
 *   courses:  tags -> tag, sections -> courseContent, studentsEnrolled -> studentsEnroled
 *   sections: subsections -> subSection
 *
 * Also repairs links the app relies on: category.courses, instructor.courses,
 * and each enrolled student's courses + CourseProgress.
 *
 *   node scripts/migrate-legacy.js           -> dry run (prints what would change)
 *   node scripts/migrate-legacy.js --apply   -> writes changes
 *
 * Idempotent: safe to run more than once.
 */
require("dotenv").config()
const dns = require("dns")
const mongoose = require("mongoose")

const APPLY = process.argv.includes("--apply")
const ids = (arr) => (Array.isArray(arr) ? arr : []).map((x) => new mongoose.Types.ObjectId(String(x)))
const union = (...lists) => {
  const seen = new Map()
  lists.flat().forEach((id) => seen.set(String(id), id))
  return [...seen.values()]
}

async function main() {
  try {
    await mongoose.connect(process.env.MONGODB_URL)
  } catch {
    dns.setServers(["8.8.8.8", "1.1.1.1"])
    await mongoose.connect(process.env.MONGODB_URL)
  }
  const db = mongoose.connection.db
  const log = (...a) => console.log(APPLY ? "[apply]" : "[dry-run]", ...a)

  // ---- sections
  const sections = await db.collection("sections").find({ subsections: { $exists: true } }).toArray()
  for (const s of sections) {
    const subSection = union(ids(s.subSection), ids(s.subsections))
    log(`section "${s.sectionName}": subsections -> subSection (${subSection.length})`)
    if (APPLY) {
      await db.collection("sections").updateOne(
        { _id: s._id },
        { $set: { subSection }, $unset: { subsections: "" } }
      )
    }
  }

  // ---- courses
  const courses = await db
    .collection("courses")
    .find({ $or: [{ sections: { $exists: true } }, { tags: { $exists: true } }, { studentsEnrolled: { $exists: true } }] })
    .toArray()

  for (const c of courses) {
    const courseContent = union(ids(c.courseContent), ids(c.sections))
    const studentsEnroled = union(ids(c.studentsEnroled), ids(c.studentsEnrolled))
    const tag = c.tag?.length ? c.tag : c.tags || []
    log(
      `course "${c.courseName}": ${courseContent.length} sections, ${studentsEnroled.length} students, ${tag.length} tags`
    )
    if (!APPLY) continue

    await db.collection("courses").updateOne(
      { _id: c._id },
      {
        $set: {
          courseContent,
          studentsEnroled,
          tag,
          ratingAndReviews: c.ratingAndReviews || [],
          level: c.level || "All Levels",
          language: c.language || "English",
        },
        $unset: { sections: "", studentsEnrolled: "", tags: "" },
      }
    )
    if (c.category) {
      await db.collection("categories").updateOne({ _id: c.category }, { $addToSet: { courses: c._id } })
    }
    if (c.instructor) {
      await db.collection("users").updateOne({ _id: c.instructor }, { $addToSet: { courses: c._id } })
    }
    for (const studentId of studentsEnroled) {
      let progress = await db.collection("courseprogresses").findOne({ courseID: c._id, userId: studentId })
      if (!progress) {
        const { insertedId } = await db
          .collection("courseprogresses")
          .insertOne({ courseID: c._id, userId: studentId, completedVideos: [], __v: 0 })
        progress = { _id: insertedId }
      }
      await db
        .collection("users")
        .updateOne({ _id: studentId }, { $addToSet: { courses: c._id, courseProgress: progress._id } })
    }
  }

  if (!sections.length && !courses.length) console.log("Nothing to migrate.")
  else if (!APPLY) console.log("\nRe-run with --apply to write these changes.")
  await mongoose.disconnect()
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
