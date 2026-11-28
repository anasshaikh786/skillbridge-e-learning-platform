const mongoose = require("mongoose")

const SubSectionSchema = new mongoose.Schema({
  title: { type: String, trim: true },
  // Seconds, stored as a string for backward compatibility
  timeDuration: { type: String, default: "0" },
  description: { type: String },
  videoUrl: { type: String },
  // Optional markdown lecture notes / transcript. Shown to enrolled students
  // and indexed for the AI tutor (RAG).
  notes: { type: String, default: "" },
})

module.exports = mongoose.model("SubSection", SubSectionSchema)
