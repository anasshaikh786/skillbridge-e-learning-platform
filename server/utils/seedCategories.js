const Category = require("../models/Category")

// Instructors can't create categories (admin-only route) and there's no admin
// UI yet, so an empty Category collection makes course creation impossible.
// Seed a sensible default set on startup when none exist.
const DEFAULT_CATEGORIES = [
  { name: "Web Development", description: "HTML, CSS, JavaScript, React, Node.js and full-stack engineering." },
  { name: "Data Science", description: "Python, data analysis, visualisation and statistics." },
  { name: "AI & Machine Learning", description: "Machine learning, deep learning, LLMs and building AI products." },
  { name: "Mobile Development", description: "Android, iOS, React Native and Flutter." },
  { name: "DSA & Interview Prep", description: "Data structures, algorithms and coding interview practice." },
  { name: "Cloud & DevOps", description: "Docker, Kubernetes, CI/CD, AWS and cloud infrastructure." },
  { name: "Cybersecurity", description: "Security fundamentals, networking and secure coding." },
  { name: "UI/UX Design", description: "Product design, Figma, prototyping and design systems." },
]

exports.DEFAULT_CATEGORIES = DEFAULT_CATEGORIES

exports.ensureDefaultCategories = async () => {
  try {
    const existing = await Category.find({}, "name").lean()
    const have = new Set(existing.map((c) => c.name.toLowerCase()))
    const missing = DEFAULT_CATEGORIES.filter(
      (c) => !have.has(c.name.toLowerCase())
    )
    if (existing.length === 0 && missing.length) {
      await Category.insertMany(missing)
      console.log(`🌱 Seeded ${missing.length} default categories`)
    }
  } catch (error) {
    console.error("Category seed failed:", error.message)
  }
}
