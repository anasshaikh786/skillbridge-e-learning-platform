const test = require("node:test")
const assert = require("node:assert")
const { getKeywords, scoreText, getCourseLectures } = require("../services/ai/retrieval")

test("getKeywords lowercases and drops common words", () => {
  const words = getKeywords("What is the useEffect Hook doing in React?")
  assert.ok(words.includes("useeffect"))
  assert.ok(words.includes("react"))
  assert.ok(!words.includes("the"))
  assert.ok(!words.includes("what"))
})

test("scoreText counts how many keywords appear in the text", () => {
  const text = "React hooks: useState and useEffect explained with examples"
  assert.strictEqual(scoreText(["useeffect", "hook"], text), 2)
  assert.strictEqual(scoreText(["python"], text), 0)
})

test("getCourseLectures flattens sections into lectures", () => {
  const course = {
    courseContent: [
      {
        sectionName: "Hooks",
        subSection: [
          { _id: "l1", title: "useState", description: "State in components", notes: "State notes" },
          { _id: "l2", title: "useEffect", description: "Side effects" },
        ],
      },
    ],
  }
  const lectures = getCourseLectures(course)
  assert.strictEqual(lectures.length, 2)
  assert.strictEqual(lectures[0].lectureId, "l1")
  assert.strictEqual(lectures[0].sectionName, "Hooks")
  assert.ok(lectures[0].text.includes("State notes"))
})
