/**
 * Retrieval layer for RAG (Retrieval-Augmented Generation).
 *
 * Pipeline:
 *   1. Chunking  - a course is split into overview, per-lecture and
 *                  lecture-notes chunks (notes are split by paragraph with a
 *                  size cap so each chunk stays focused).
 *   2. Indexing  - chunks are upserted into MongoDB (KnowledgeChunk) keyed by a
 *                  content hash, so only new/edited content is (re)embedded.
 *   3. Retrieval - hybrid search:
 *                    • sparse: Okapi BM25 over the course's chunks (always on)
 *                    • dense:  cosine similarity on Voyage embeddings
 *                              (when VOYAGE_API_KEY is set)
 *                  results are merged with Reciprocal Rank Fusion (RRF).
 */
const crypto = require("crypto")
const Course = require("../../models/Course")
const KnowledgeChunk = require("../../models/KnowledgeChunk")
// Registered for the populate() calls below
require("../../models/Category")
require("../../models/Section")
require("../../models/Subsection")
require("../../models/User")
require("../../models/RatingandReview")

// ---------------------------------------------------------------- tokenizing
const STOPWORDS = new Set(
  `a an and are as at be but by can do does for from has have how i if in into is it its
   me my of on or so than that the their them then there these they this to was we what
   when where which who why will with you your about also any just not no more most other
   some such only own same very should would could explain tell please`.split(/\s+/)
)

const stem = (w) =>
  w.length > 4
    ? w.replace(/(ingly|edly|ing|edly|ies|ied|es|ed|ly|s)$/, (m) =>
        m === "ies" || m === "ied" ? "y" : ""
      )
    : w

const tokenize = (text) =>
  String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s]/g, " ")
    .split(/\s+/)
    .map((t) => t.replace(/^\.+|\.+$/g, ""))
    .filter((t) => t && t.length > 1 && !STOPWORDS.has(t))
    .map(stem)

// ---------------------------------------------------------------- BM25
function bm25Rank(query, docs, { k1 = 1.4, b = 0.75 } = {}) {
  const qTerms = [...new Set(tokenize(query))]
  if (!qTerms.length || !docs.length) return []

  const docTokens = docs.map((d) => tokenize(d.text))
  const avgLen =
    docTokens.reduce((s, t) => s + t.length, 0) / docTokens.length || 1
  const df = new Map()
  docTokens.forEach((tokens) =>
    new Set(tokens).forEach((t) => df.set(t, (df.get(t) || 0) + 1))
  )
  const N = docs.length

  return docs
    .map((doc, i) => {
      const tf = new Map()
      docTokens[i].forEach((t) => tf.set(t, (tf.get(t) || 0) + 1))
      let score = 0
      for (const term of qTerms) {
        const f = tf.get(term)
        if (!f) continue
        const idf = Math.log(1 + (N - df.get(term) + 0.5) / (df.get(term) + 0.5))
        score +=
          idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * docTokens[i].length) / avgLen)))
      }
      return { doc, score }
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
}

// ---------------------------------------------------------------- embeddings
const voyageEnabled = () => Boolean(process.env.VOYAGE_API_KEY)

async function embed(texts, inputType) {
  const res = await fetch("https://api.voyageai.com/v1/embeddings", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.VOYAGE_API_KEY}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      input: texts,
      model: process.env.VOYAGE_MODEL || "voyage-3.5-lite",
      input_type: inputType,
    }),
  })
  if (!res.ok) throw new Error(`Voyage ${res.status}: ${await res.text()}`)
  const json = await res.json()
  return json.data.map((d) => d.embedding)
}

const cosine = (a, b) => {
  let dot = 0
  let na = 0
  let nb = 0
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]
    na += a[i] * a[i]
    nb += b[i] * b[i]
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb) || 1)
}

// ---------------------------------------------------------------- chunking
const MAX_CHUNK_CHARS = 1200

function splitNotes(notes) {
  const paragraphs = String(notes || "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
  const chunks = []
  let current = ""
  for (const p of paragraphs) {
    if ((current + "\n\n" + p).length > MAX_CHUNK_CHARS && current) {
      chunks.push(current)
      current = p
    } else {
      current = current ? `${current}\n\n${p}` : p
    }
  }
  if (current) chunks.push(current)
  // Hard-split any single oversized paragraph
  return chunks.flatMap((c) =>
    c.length <= MAX_CHUNK_CHARS * 1.5
      ? [c]
      : c.match(new RegExp(`[\\s\\S]{1,${MAX_CHUNK_CHARS}}`, "g"))
  )
}

const hashOf = (text) => crypto.createHash("sha1").update(text).digest("hex")

function buildCourseChunks(rawCourse) {
  // Tolerate partially-populated / legacy documents
  const course = {
    ...rawCourse,
    courseContent: (rawCourse.courseContent || []).filter(Boolean).map((s) => ({
      ...s,
      subSection: (s.subSection || []).filter(Boolean),
    })),
  }
  const chunks = []
  const overview = [
    `Course: ${course.courseName}`,
    course.category?.name && `Category: ${course.category.name}`,
    course.level && `Level: ${course.level}`,
    `Description: ${course.courseDescription || ""}`,
    `What you will learn: ${course.whatYouWillLearn || ""}`,
    course.tag?.length && `Topics: ${course.tag.join(", ")}`,
    course.instructions?.length &&
      `Requirements: ${course.instructions.join("; ")}`,
    `Curriculum: ${course.courseContent
      .map(
        (s, i) =>
          `Section ${i + 1} "${s.sectionName}" (${s.subSection
            .map((l) => l.title)
            .join(", ")})`
      )
      .join(" | ")}`,
  ]
    .filter(Boolean)
    .join("\n")
  chunks.push({ sourceType: "overview", title: "Course overview", text: overview })

  course.courseContent.forEach((section) => {
    section.subSection.forEach((lecture) => {
      chunks.push({
        sourceType: "lecture",
        sourceId: lecture._id.toString(),
        sectionName: section.sectionName,
        title: lecture.title,
        text: `Section: ${section.sectionName}\nLecture: ${lecture.title}\n${lecture.description || ""}`,
      })
      splitNotes(lecture.notes).forEach((part, idx) => {
        chunks.push({
          sourceType: "notes",
          sourceId: lecture._id.toString(),
          sectionName: section.sectionName,
          title: `${lecture.title} — notes${idx ? ` (part ${idx + 1})` : ""}`,
          text: `Lecture: ${lecture.title}\n${part}`,
        })
      })
    })
  })

  return chunks.map((c) => ({ ...c, hash: hashOf(`${c.sourceType}|${c.title}|${c.text}`) }))
}

// ---------------------------------------------------------------- indexing
async function loadCourseForIndex(courseId) {
  return Course.findById(courseId)
    .populate("category", "name")
    .populate({ path: "courseContent", populate: { path: "subSection" } })
    .lean()
}

/** Sync the KnowledgeChunk index for a course. Returns the live chunks. */
async function syncCourseIndex(courseId) {
  const course = await loadCourseForIndex(courseId)
  if (!course) return { course: null, chunks: [] }

  const fresh = buildCourseChunks(course)
  const freshHashes = new Set(fresh.map((c) => c.hash))
  const existing = await KnowledgeChunk.find({ course: courseId })
    .select("+embedding")
    .lean()
  const existingHashes = new Set(existing.map((c) => c.hash))

  const toInsert = fresh.filter((c) => !existingHashes.has(c.hash))
  const staleIds = existing.filter((c) => !freshHashes.has(c.hash)).map((c) => c._id)

  if (staleIds.length) await KnowledgeChunk.deleteMany({ _id: { $in: staleIds } })
  if (toInsert.length) {
    await KnowledgeChunk.insertMany(
      toInsert.map((c) => ({ ...c, course: courseId })),
      { ordered: false }
    ).catch((e) => {
      // Duplicate-key races between concurrent requests are harmless
      if (e.code !== 11000) throw e
    })
  }

  let chunks = await KnowledgeChunk.find({ course: courseId }).select("+embedding").lean()

  // Embed anything missing a vector (only new/edited chunks after first run)
  if (voyageEnabled()) {
    const missing = chunks.filter((c) => !c.embedding?.length)
    try {
      for (let i = 0; i < missing.length; i += 64) {
        const batch = missing.slice(i, i + 64)
        const vectors = await embed(batch.map((c) => c.text), "document")
        await Promise.all(
          batch.map((c, j) => {
            c.embedding = vectors[j]
            return KnowledgeChunk.updateOne({ _id: c._id }, { embedding: vectors[j] })
          })
        )
      }
    } catch (error) {
      console.error("Embedding failed, falling back to BM25 only:", error.message)
    }
  }

  return { course, chunks }
}

/**
 * Hybrid retrieval over one course. Returns the top-k chunks, most relevant first.
 * `boostLectureId` nudges chunks from the lecture the student is watching.
 */
async function retrieveForCourse(courseId, query, { k = 6, boostLectureId } = {}) {
  const { course, chunks } = await syncCourseIndex(courseId)
  if (!course) return { course: null, results: [] }

  const RRF_K = 60
  const fused = new Map()
  const addRanking = (ranked, weight = 1) =>
    ranked.forEach((r, rank) => {
      const id = r.doc._id.toString()
      const prev = fused.get(id) || { doc: r.doc, score: 0 }
      prev.score += weight / (RRF_K + rank + 1)
      fused.set(id, prev)
    })

  addRanking(bm25Rank(query, chunks).slice(0, 20))

  if (voyageEnabled() && chunks.some((c) => c.embedding?.length)) {
    try {
      const [qVec] = await embed([query], "query")
      const dense = chunks
        .filter((c) => c.embedding?.length)
        .map((doc) => ({ doc, score: cosine(qVec, doc.embedding) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 20)
      addRanking(dense)
    } catch (error) {
      console.error("Query embedding failed:", error.message)
    }
  }

  if (boostLectureId) {
    const current = chunks.filter((c) => c.sourceId === String(boostLectureId))
    addRanking(current.map((doc) => ({ doc })), 0.5)
  }

  // Always give the model the course overview for orientation
  const overview = chunks.find((c) => c.sourceType === "overview")
  if (overview && !fused.has(overview._id.toString())) {
    fused.set(overview._id.toString(), { doc: overview, score: 0 })
  }

  const results = [...fused.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
    .map(({ doc, score }) => {
      const { embedding, ...rest } = doc
      return { ...rest, score }
    })

  return { course, results }
}

/** Sparse retrieval over the published catalog (for the course advisor). */
async function retrieveCatalog(query, { k = 8 } = {}) {
  const courses = await Course.find({ status: "Published" })
    .select("courseName courseDescription whatYouWillLearn tag level price category studentsEnroled ratingAndReviews thumbnail instructor")
    .populate("category", "name")
    .populate("instructor", "firstName lastName")
    .populate("ratingAndReviews", "rating")
    .lean()

  const docs = courses.map((c) => ({
    _id: c._id,
    course: c,
    text: [
      c.courseName,
      c.courseName, // title counts double
      c.category?.name,
      c.level,
      c.tag?.join(" "),
      c.courseDescription,
      c.whatYouWillLearn,
    ]
      .filter(Boolean)
      .join(" "),
  }))

  // Small catalogs: give the model everything, ranked by relevance
  const ranked = bm25Rank(query, docs).map((r) => r.doc)
  const rest = docs.filter((d) => !ranked.includes(d))
  const ordered = [...ranked, ...rest.sort((a, b) =>
    (b.course.studentsEnroled?.length || 0) - (a.course.studentsEnroled?.length || 0)
  )]
  return ordered.slice(0, Math.max(k, docs.length <= 15 ? docs.length : k)).map((d) => d.course)
}

module.exports = {
  tokenize,
  bm25Rank,
  buildCourseChunks,
  splitNotes,
  syncCourseIndex,
  retrieveForCourse,
  retrieveCatalog,
  voyageEnabled,
}
