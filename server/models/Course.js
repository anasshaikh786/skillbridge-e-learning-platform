const mongoose = require("mongoose")

const coursesSchema = new mongoose.Schema(
  {
    courseName: { type: String, trim: true },
    courseDescription: { type: String },
    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "user",
    },
    whatYouWillLearn: { type: String },
    courseContent: [{ type: mongoose.Schema.Types.ObjectId, ref: "Section" }],
    ratingAndReviews: [
      { type: mongoose.Schema.Types.ObjectId, ref: "RatingAndReview" },
    ],
    price: { type: Number, min: 0, default: 0 },
    thumbnail: { type: String },
    tag: { type: [String], required: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
    studentsEnroled: [{ type: mongoose.Schema.Types.ObjectId, ref: "user" }],
    instructions: { type: [String] },
    level: {
      type: String,
      enum: ["Beginner", "Intermediate", "Advanced", "All Levels"],
      default: "All Levels",
    },
    language: { type: String, default: "English" },
    status: { type: String, enum: ["Draft", "Published"], default: "Draft" },
  },
  { timestamps: true }
)

coursesSchema.index({ status: 1, category: 1 })
coursesSchema.index({ courseName: "text", courseDescription: "text", tag: "text" })

module.exports = mongoose.model("Course", coursesSchema)
