// Load environment variables before anything else reads process.env
require("dotenv").config()

const express = require("express")
const cookieParser = require("cookie-parser")
const cors = require("cors")
const fileUpload = require("express-fileupload")
const os = require("os")

const database = require("./config/database")
const { cloudinaryConnect } = require("./config/cloudinary")
const { mailStatus } = require("./utils/mailSender")
const { aiStatus } = require("./services/ai/claudeClient")

const userRoutes = require("./routes/user")
const profileRoutes = require("./routes/profile")
const courseRoutes = require("./routes/Course")
const paymentRoutes = require("./routes/Payments")
const contactUsRoute = require("./routes/Contact")
const aiRoutes = require("./routes/ai")

const app = express()
const PORT = process.env.PORT || 4000

database.connect()
cloudinaryConnect()

// Render / Vercel sit behind a proxy - needed for correct client IPs in rate limiting
app.set("trust proxy", 1)

app.use(express.json({ limit: "2mb" }))
app.use(cookieParser())

const allowedOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""))
  .filter(Boolean)

app.use(
  cors({
    origin: (origin, callback) => {
      const normalizedOrigin = origin ? origin.replace(/\/$/, "") : origin
      if (
        !origin ||
        allowedOrigins.includes(normalizedOrigin) ||
        /^https:\/\/skillbridge-e-learning-platform.*\.vercel\.app$/.test(
          normalizedOrigin
        ) ||
        /^http:\/\/localhost:\d+$/.test(normalizedOrigin)
      ) {
        return callback(null, true)
      }
      return callback(new Error("Not allowed by CORS"))
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
)

app.use(
  fileUpload({
    useTempFiles: true,
    // os.tmpdir() works on Windows (local dev) and Linux (Render)
    tempFileDir: os.tmpdir(),
    limits: { fileSize: 200 * 1024 * 1024 },
  })
)

app.use("/api/v1/auth", userRoutes)
app.use("/api/v1/profile", profileRoutes)
app.use("/api/v1/course", courseRoutes)
app.use("/api/v1/payment", paymentRoutes)
app.use("/api/v1/reach", contactUsRoute)
app.use("/api/v1/ai", aiRoutes)

app.get("/", (req, res) =>
  res.json({ success: true, message: "SkillBridge API is up and running" })
)

app.get("/api/v1/health", (req, res) =>
  res.json({
    success: true,
    message: "SkillBridge API is healthy",
    mail: mailStatus(),
    ai: aiStatus(),
    payments: {
      razorpayConfigured: Boolean(
        process.env.RAZORPAY_KEY && process.env.RAZORPAY_SECRET
      ),
      demoMode: process.env.PAYMENT_MODE === "demo",
    },
  })
)

// 404 for unknown API routes
app.use("/api", (req, res) =>
  res.status(404).json({ success: false, message: "Route not found" })
)

// Central error handler (e.g. CORS rejections, malformed JSON)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err.message)
  res
    .status(err.status || 500)
    .json({ success: false, message: err.message || "Internal server error" })
})

app.listen(PORT, () => {
  console.log(`App is listening at ${PORT}`)
})
