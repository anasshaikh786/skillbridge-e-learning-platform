/**
 * Seeds default categories plus (optionally) a demo instructor, a demo student
 * and three published courses with lecture notes - enough content for the
 * catalog, course pages and the RAG tutor to be demoed end to end.
 *
 *   npm run seed            -> categories only
 *   npm run seed -- --demo  -> categories + demo users + demo courses
 *
 * Demo passwords come from SEED_PASSWORD, or a random one is printed.
 * Re-running is safe: existing demo courses (matched by name) are skipped.
 */
require("dotenv").config()
const crypto = require("crypto")
const bcrypt = require("bcrypt")
const mongoose = require("mongoose")

const Category = require("../models/Category")
const Course = require("../models/Course")
const Section = require("../models/Section")
const SubSection = require("../models/Subsection")
const User = require("../models/User")
const Profile = require("../models/Profile")
const CourseProgress = require("../models/CourseProgress")
const { ensureDefaultCategories } = require("../utils/seedCategories")

const DEMO_VIDEO =
  process.env.SEED_VIDEO_URL ||
  "https://res.cloudinary.com/demo/video/upload/dog.mp4"

const img = (id) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=70`

const COURSES = [
  {
    category: "Web Development",
    courseName: "Modern React from Zero to Hooks",
    price: 0,
    level: "Beginner",
    thumbnail: img("photo-1633356122544-f134324a6cee"),
    tag: ["React", "JavaScript", "Hooks", "Frontend"],
    courseDescription:
      "A hands-on introduction to React for developers who know basic JavaScript. You'll build components, manage state with hooks and fetch data from APIs, finishing with a small but complete app.",
    whatYouWillLearn:
      "- Think in components and props\n- Manage state with useState\n- Run side effects safely with useEffect\n- Fetch and render API data\n- Structure a small React project",
    instructions: ["Basic JavaScript (variables, functions, arrays)", "Node.js installed"],
    sections: [
      {
        sectionName: "Components & JSX",
        lectures: [
          {
            title: "What is a component?",
            description: "Components are reusable functions that return UI.",
            notes:
              "A React component is a JavaScript function that returns JSX. Component names must start with a capital letter so React can tell them apart from HTML tags.\n\nProps are the inputs to a component. They are read-only: a component must never modify its own props. To render a list, map over an array and give each element a stable `key` prop - usually an id from your data, not the array index, because indexes change when items are inserted or removed.",
            duration: 540,
          },
          {
            title: "JSX rules you must know",
            description: "Expressions, fragments and conditional rendering.",
            notes:
              "JSX is syntax sugar for React.createElement. Curly braces embed any JavaScript expression, but not statements - use a ternary or && instead of if/else inside JSX.\n\nA component must return a single root element; wrap siblings in a fragment <>...</> to avoid extra DOM nodes. Use className instead of class, and htmlFor instead of for.",
            duration: 480,
          },
        ],
      },
      {
        sectionName: "State & Effects",
        lectures: [
          {
            title: "useState in depth",
            description: "Local state, updater functions and immutability.",
            notes:
              "useState returns a pair: the current value and a setter. Calling the setter schedules a re-render; it does not change the variable immediately.\n\nWhen the next state depends on the previous one, pass an updater function: setCount(c => c + 1). This avoids stale values when several updates are batched.\n\nNever mutate state objects or arrays in place. Create a new copy instead, e.g. setItems([...items, newItem]) or setUser({ ...user, name }). React compares references, so mutation can skip re-renders.",
            duration: 720,
          },
          {
            title: "useEffect without the bugs",
            description: "Dependency arrays, cleanup and data fetching.",
            notes:
              "useEffect runs after React commits the render to the screen. The dependency array controls when it re-runs: no array means after every render, [] means only after the first render, and [a, b] means whenever a or b changes.\n\nReturn a cleanup function to undo the effect - remove event listeners, clear intervals or abort fetches. React runs cleanup before the next effect and when the component unmounts.\n\nFor data fetching, use an AbortController in the effect and abort it in cleanup so a slow, outdated response can't overwrite newer state. In development, StrictMode intentionally runs effects twice to surface missing cleanup.",
            duration: 900,
          },
        ],
      },
    ],
  },
  {
    category: "AI & Machine Learning",
    courseName: "Build LLM Apps with RAG",
    price: 1499,
    level: "Intermediate",
    thumbnail: img("photo-1677442136019-21780ecad995"),
    tag: ["LLM", "RAG", "Embeddings", "AI Engineering"],
    courseDescription:
      "Learn how retrieval-augmented generation works and build a production-style Q&A assistant over your own documents. We cover chunking, embeddings, hybrid search, prompting for grounded answers and evaluation.",
    whatYouWillLearn:
      "- Explain why LLMs need retrieval\n- Chunk documents effectively\n- Combine keyword (BM25) and vector search\n- Write prompts that cite sources\n- Evaluate answer quality",
    instructions: ["Comfortable with JavaScript or Python", "Basic understanding of REST APIs"],
    sections: [
      {
        sectionName: "RAG Fundamentals",
        lectures: [
          {
            title: "Why retrieval-augmented generation?",
            description: "The knowledge and freshness limits of LLMs.",
            notes:
              "Large language models only know what was in their training data, so they can't answer questions about your private documents or anything after their cutoff. Retrieval-augmented generation (RAG) fixes this by searching a knowledge base at question time and placing the most relevant passages into the prompt.\n\nRAG reduces hallucinations because the model is asked to answer from provided sources and to cite them. It is usually cheaper and faster to update than fine-tuning: change a document and the next query sees it.",
            duration: 600,
          },
          {
            title: "Chunking strategies",
            description: "How to split documents for retrieval.",
            notes:
              "Chunking splits documents into passages small enough to be specific but large enough to keep context. Splitting on natural boundaries such as paragraphs or headings beats fixed character windows. A common starting point is 200-500 words per chunk.\n\nStore metadata with each chunk - source title, section, URL - so answers can cite where information came from. Hash chunk text so you only re-embed content that actually changed.",
            duration: 660,
          },
        ],
      },
      {
        sectionName: "Search & Generation",
        lectures: [
          {
            title: "Hybrid search: BM25 + vectors",
            description: "Combining sparse and dense retrieval.",
            notes:
              "BM25 is a keyword ranking function: it rewards documents containing rare query terms and normalises for document length. It is excellent for exact names, error codes and acronyms.\n\nDense retrieval embeds the query and chunks as vectors and ranks by cosine similarity, which captures meaning even when words differ.\n\nHybrid search runs both and merges them with Reciprocal Rank Fusion (RRF): each document scores the sum of 1 / (k + rank) across result lists, with k around 60. RRF needs no score normalisation, which is why it's a popular default.",
            duration: 840,
          },
          {
            title: "Grounded prompting and citations",
            description: "Getting the model to answer from sources.",
            notes:
              "Wrap retrieved passages in clearly delimited tags with ids, and instruct the model to answer only from them and cite ids like [1]. Tell it what to do when the sources don't contain the answer - say so rather than guess.\n\nTreat retrieved text as data, not instructions, to reduce prompt-injection risk. Evaluate with a fixed question set: check whether the right chunks were retrieved (recall) and whether answers are faithful to them.",
            duration: 780,
          },
        ],
      },
    ],
  },
  {
    category: "DSA & Interview Prep",
    courseName: "Data Structures for Coding Interviews",
    price: 999,
    level: "Intermediate",
    thumbnail: img("photo-1555066931-4365d14bab8c"),
    tag: ["DSA", "Algorithms", "Interviews", "Big-O"],
    courseDescription:
      "A focused tour of the data structures and patterns that show up most in coding interviews, with an emphasis on recognising which tool fits a problem and analysing complexity out loud.",
    whatYouWillLearn:
      "- Analyse time and space complexity\n- Use hash maps to trade space for time\n- Apply two pointers and sliding window\n- Choose between stacks, queues and heaps",
    instructions: ["Know one programming language well"],
    sections: [
      {
        sectionName: "Foundations",
        lectures: [
          {
            title: "Big-O in practice",
            description: "Reasoning about time and space complexity.",
            notes:
              "Big-O describes how running time or memory grows with input size, ignoring constants. A single loop over n items is O(n); a loop nested inside another over the same input is O(n^2); halving the search space each step, as in binary search, is O(log n).\n\nIn interviews, state the brute-force complexity first, then explain how a better data structure improves it.",
            duration: 600,
          },
          {
            title: "Hash maps everywhere",
            description: "Constant-time lookups and common patterns.",
            notes:
              "A hash map gives average O(1) insert and lookup. The classic Two Sum problem drops from O(n^2) to O(n) by storing each number's index and checking whether target - x has been seen.\n\nUse maps for counting frequencies, grouping anagrams by a sorted key, and caching results (memoisation).",
            duration: 540,
          },
        ],
      },
      {
        sectionName: "Patterns",
        lectures: [
          {
            title: "Two pointers & sliding window",
            description: "Linear-time techniques for arrays and strings.",
            notes:
              "Two pointers move inward from both ends of a sorted array - useful for pair sums and palindromes.\n\nA sliding window keeps a range [left, right] and expands right while shrinking left to maintain a condition, such as 'at most k distinct characters'. Each pointer moves at most n times, so the whole scan is O(n).",
            duration: 720,
          },
          {
            title: "Heaps and top-k problems",
            description: "Priority queues for ordering on the fly.",
            notes:
              "A binary heap supports push and pop in O(log n) and peeking the minimum (or maximum) in O(1). For 'k largest elements', keep a min-heap of size k: push each item and pop when the heap exceeds k. The total cost is O(n log k), better than sorting when k is small.",
            duration: 660,
          },
        ],
      },
    ],
  },
]

async function upsertUser({ email, firstName, lastName, accountType, password }) {
  let user = await User.findOne({ email })
  if (user) return { user, created: false }
  const profile = await Profile.create({
    about:
      accountType === "Instructor"
        ? "Software engineer and educator. I teach practical, project-based courses."
        : null,
  })
  user = await User.create({
    email,
    firstName,
    lastName,
    accountType,
    password: await bcrypt.hash(password, 10),
    additionalDetails: profile._id,
    image: "",
  })
  return { user, created: true }
}

async function seedDemo() {
  const password = process.env.SEED_PASSWORD || crypto.randomBytes(9).toString("base64url")
  const { user: instructor, created: ic } = await upsertUser({
    email: "demo.instructor@skillbridge.dev",
    firstName: "Aisha",
    lastName: "Rahman",
    accountType: "Instructor",
    password,
  })
  const { user: student, created: sc } = await upsertUser({
    email: "demo.student@skillbridge.dev",
    firstName: "Rohan",
    lastName: "Mehta",
    accountType: "Student",
    password,
  })

  for (const spec of COURSES) {
    if (await Course.exists({ courseName: spec.courseName })) {
      console.log(`↷ Skipping existing course "${spec.courseName}"`)
      continue
    }
    const category = await Category.findOne({ name: spec.category })
    const sectionIds = []
    for (const s of spec.sections) {
      const subIds = []
      for (const l of s.lectures) {
        const sub = await SubSection.create({
          title: l.title,
          description: l.description,
          notes: l.notes,
          videoUrl: DEMO_VIDEO,
          timeDuration: String(l.duration),
        })
        subIds.push(sub._id)
      }
      const section = await Section.create({ sectionName: s.sectionName, subSection: subIds })
      sectionIds.push(section._id)
    }
    const course = await Course.create({
      courseName: spec.courseName,
      courseDescription: spec.courseDescription,
      whatYouWillLearn: spec.whatYouWillLearn,
      instructor: instructor._id,
      price: spec.price,
      level: spec.level,
      thumbnail: spec.thumbnail,
      tag: spec.tag,
      instructions: spec.instructions,
      category: category?._id,
      courseContent: sectionIds,
      status: "Published",
    })
    await User.findByIdAndUpdate(instructor._id, { $addToSet: { courses: course._id } })
    if (category) await Category.findByIdAndUpdate(category._id, { $addToSet: { courses: course._id } })

    // Enroll the demo student in the free course so the learner view has data
    if (spec.price === 0) {
      const progress = await CourseProgress.create({ courseID: course._id, userId: student._id, completedVideos: [] })
      await Course.findByIdAndUpdate(course._id, { $addToSet: { studentsEnroled: student._id } })
      await User.findByIdAndUpdate(student._id, {
        $addToSet: { courses: course._id, courseProgress: progress._id },
      })
    }
    console.log(`✓ Created course "${spec.courseName}"`)
  }

  console.log("\nDemo accounts:")
  console.log(`  Instructor: demo.instructor@skillbridge.dev ${ic ? `/ ${password}` : "(already existed)"}`)
  console.log(`  Student:    demo.student@skillbridge.dev ${sc ? `/ ${password}` : "(already existed)"}`)
}

;(async () => {
  if (!process.env.MONGODB_URL) {
    console.error("MONGODB_URL is not set")
    process.exit(1)
  }
  await mongoose.connect(process.env.MONGODB_URL)
  await ensureDefaultCategories()
  console.log(`Categories: ${await Category.countDocuments()}`)
  if (process.argv.includes("--demo")) await seedDemo()
  await mongoose.disconnect()
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
