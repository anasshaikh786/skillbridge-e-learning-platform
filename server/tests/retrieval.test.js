const test = require("node:test")
const assert = require("node:assert")
const {
  tokenize,
  bm25Rank,
  buildCourseChunks,
  splitNotes,
} = require("../services/ai/retrieval")

test("tokenize lowercases, drops stopwords and stems", () => {
  const tokens = tokenize("What is the useEffect Hook doing in React components?")
  assert.ok(tokens.includes("useeffect"))
  assert.ok(tokens.includes("react"))
  assert.ok(tokens.includes("component"))
  assert.ok(!tokens.includes("the"))
})

test("bm25 ranks the most relevant document first", () => {
  const docs = [
    { _id: "a", text: "Python pandas dataframes and data cleaning" },
    { _id: "b", text: "React hooks: useState and useEffect explained with examples" },
    { _id: "c", text: "Express middleware, routing and REST API design in Node.js" },
  ]
  assert.strictEqual(bm25Rank("when does useEffect run", docs)[0].doc._id, "b")
  assert.strictEqual(bm25Rank("express routing middleware", docs)[0].doc._id, "c")
  assert.strictEqual(bm25Rank("quantum chromodynamics", docs).length, 0)
})

test("splitNotes keeps chunks under the size cap", () => {
  const notes = Array.from({ length: 10 }, (_, i) => `Paragraph ${i} ` + "x".repeat(400)).join("\n\n")
  const parts = splitNotes(notes)
  assert.ok(parts.length > 1)
  parts.forEach((p) => assert.ok(p.length <= 1800))
})

test("buildCourseChunks emits overview, lecture and notes chunks with stable hashes", () => {
  const course = {
    courseName: "React Basics",
    courseDescription: "Learn React",
    whatYouWillLearn: "Components",
    tag: ["react"],
    instructions: [],
    category: { name: "Web Development" },
    courseContent: [
      {
        sectionName: "Hooks",
        subSection: [
          { _id: "l1", title: "useState", description: "State in function components", notes: "State notes" },
        ],
      },
    ],
  }
  const chunks = buildCourseChunks(course)
  assert.deepStrictEqual(chunks.map((c) => c.sourceType), ["overview", "lecture", "notes"])
  assert.strictEqual(buildCourseChunks(course)[2].hash, chunks[2].hash)
  course.courseContent[0].subSection[0].notes = "Edited notes"
  assert.notStrictEqual(buildCourseChunks(course)[2].hash, chunks[2].hash)
})
