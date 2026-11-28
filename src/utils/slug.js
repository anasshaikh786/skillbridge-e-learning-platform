// "AI & Machine Learning" -> "ai-machine-learning"
export const slugify = (name = "") =>
  name
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
