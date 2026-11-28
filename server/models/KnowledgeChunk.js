const mongoose = require("mongoose")

/**
 * A retrievable piece of course knowledge for RAG.
 * Chunks are derived from course metadata, section/lecture titles,
 * descriptions and lecture notes. `hash` lets the indexer skip unchanged
 * chunks so embeddings are only computed for new/edited content.
 */
const knowledgeChunkSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
      index: true,
    },
    sourceType: {
      type: String,
      enum: ["overview", "lecture", "notes"],
      required: true,
    },
    sourceId: { type: String },
    sectionName: { type: String },
    title: { type: String },
    text: { type: String, required: true },
    hash: { type: String, required: true },
    // Optional dense embedding (filled when VOYAGE_API_KEY is configured)
    embedding: { type: [Number], default: undefined, select: false },
  },
  { timestamps: true }
)

knowledgeChunkSchema.index({ course: 1, hash: 1 }, { unique: true })

module.exports = mongoose.model("KnowledgeChunk", knowledgeChunkSchema)
