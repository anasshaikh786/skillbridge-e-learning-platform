# SkillBridge: AI-powered E-Learning Platform (MERN + RAG)

SkillBridge is a full-stack ed-tech platform where instructors publish video courses and students learn with an **AI tutor that answers from the course's own material**. The tutor uses retrieval-augmented generation (RAG) and cites the exact lecture each answer came from.

**Stack:** React 18 · Redux Toolkit · Tailwind CSS · Node.js · Express · MongoDB/Mongoose · Claude API · Cloudinary · Razorpay · JWT

---

## Features

### Learners
- Browse, search and filter the catalog (category, level, price, sort), with shareable URL filters.
- Email OTP signup, login, forgot/reset password
- Free enrollment or Razorpay checkout, plus cart and wishlist
- Course player with progress tracking, lecture notes and prev/next navigation
- **AI Tutor** (RAG): ask questions while watching. Answers are grounded in the course's lectures and notes, with clickable `[1]` citations that jump to the source lecture
- **AI practice quizzes**: generate a 5-question quiz for any lecture, with explanations
- **AI Course Advisor**: a site-wide chat that recommends courses and learning paths from the live catalog
- Ratings and reviews

### Instructors
- Three-step course wizard: details, curriculum (sections, video lectures, markdown notes), publish
- **AI course assistant**: drafts the description, outcomes, tags, requirements and a curriculum outline from a title
- Dashboard with students, revenue and rating stats and a Chart.js insights chart
- Edit, unpublish and delete courses

---

## Architecture

```mermaid
flowchart LR
  subgraph Client [React SPA - Vercel]
    UI[Pages & components] --> Store[Redux store]
    UI -->|REST + JWT| API
    UI -->|fetch + SSE stream| AIAPI
  end
  subgraph Server [Express API - Render]
    API[REST controllers]
    AIAPI[AI controllers] --> RET[Retrieval: BM25 + vectors + RRF]
    AIAPI --> LLM[Claude API]
  end
  API --> DB[(MongoDB Atlas)]
  RET --> DB
  API --> CDN[Cloudinary media]
  API --> MAIL[Brevo / SMTP email]
  API --> PAY[Razorpay]
```

### How the RAG tutor works

1. **Chunking.** Each course is split into an overview chunk, one chunk per lecture (title and description), and paragraph-based chunks of the lecture notes (capped at about 1,200 characters).
2. **Indexing.** Chunks are stored in a `KnowledgeChunk` collection keyed by a SHA-1 content hash, so edits re-index only what changed. If `VOYAGE_API_KEY` is set, chunks also get dense embeddings, computed once per new or edited chunk.
3. **Hybrid retrieval.** A question is scored with **Okapi BM25** (implemented from scratch) and, when available, **cosine similarity** on embeddings. The two rankings are merged with **Reciprocal Rank Fusion**. Chunks from the lecture being watched get a small boost.
4. **Grounded generation.** The top chunks are passed to Claude inside `<source id="n">` tags. The model must cite ids, say when the material doesn't cover a question, and treat sources as data rather than instructions (prompt-injection hygiene).
5. **Streaming.** Answers stream to the browser over Server-Sent Events. The client parses SSE from `fetch()` so it can send the JWT and stop generation mid-answer.

Quizzes and the instructor assistant use **structured outputs** (JSON Schema) and are validated server-side before reaching the UI.

---

## Getting started

### Prerequisites
Node.js 20+, a MongoDB Atlas cluster, and a Cloudinary account. An Anthropic API key enables the AI features; everything else works without it.

```bash
# 1. Install
npm install
cd server && npm install && cd ..

# 2. Configure
cp .env.example .env                 # frontend
cp server/.env.example server/.env   # backend, then fill in values

# 3. (Optional) seed demo content: categories, a demo instructor/student and 3 courses
cd server && npm run seed -- --demo && cd ..

# 4. Run both apps
npm run dev        # React on :3000, API on :4000
```

With no email provider configured in development, **OTP codes are printed to the server console**, so you can sign up locally without SMTP.

### Scripts

| Where | Command | What it does |
|---|---|---|
| root | `npm run dev` | Client and server together |
| root | `npm run build` | Production React build |
| server | `npm test` | Unit tests (tokenizer, BM25 ranking, chunking, hashing) |
| server | `npm run seed [-- --demo]` | Seed categories (plus optional demo data) |
| server | `node scripts/migrate-legacy.js [--apply]` | Migrate documents from the older schema |

---

## Deployment

- **Frontend → Vercel.** Set `REACT_APP_BASE_URL=https://<your-api>.onrender.com/api/v1`.
- **Backend → Render.** `render.yaml` is included. Set the secret env vars in the dashboard.
- **Email on Render.** The free tier blocks outbound SMTP ports, so Gmail SMTP fails there. Use the **Brevo** HTTP API (`BREVO_API_KEY` + a verified `MAIL_FROM`).
- **Cold starts.** Render's free tier sleeps when idle. The client allows a 75s timeout and shows "server waking up, try again" states with retry buttons.

---

## API overview

| Area | Endpoints (`/api/v1`) |
|---|---|
| Auth | `POST /auth/sendotp`, `/auth/signup`, `/auth/login`, `/auth/reset-password-token`, `/auth/reset-password`, `/auth/changepassword` |
| Courses | `GET /course/getAllCourses?search&category&level&price&sort`, `POST /course/getCourseDetails`, `/course/getFullCourseDetails`, `/course/createCourse`, `/course/editCourse`, `DELETE /course/deleteCourse` |
| Curriculum | `POST /course/addSection`, `/updateSection`, `/deleteSection`, `/addSubSection`, `/updateSubSection`, `/deleteSubSection` |
| Learning | `POST /course/updateCourseProgress`, `/course/createRating`, `GET /course/getReviews` |
| Profile | `GET /profile/getUserDetails`, `/getEnrolledCourses`, `/instructorDashboard`, `/wishlist`; `POST /profile/wishlist/toggle`; `PUT /updateProfile`, `/updateDisplayPicture` |
| Payments | `POST /payment/capturePayment`, `/verifyPayment` |
| AI | `POST /ai/tutor/:courseId` (SSE), `/ai/advisor` (SSE), `/ai/quiz/:courseId`, `/ai/course-assist`; `GET /ai/status` |

### Security notes
- OTPs are generated with `crypto.randomInt`, stored as bcrypt hashes, expire after 10 minutes, allow 5 attempts, and have a 45s resend cooldown
- Password-reset tokens are stored hashed and are single-use
- Rate limiting on auth, OTP and AI routes; role and ownership checks on every course mutation
- Login errors don't reveal whether an email is registered

---

## Roadmap
Gamification (streaks, badges) · personalised learning paths from progress data · discussion threads · mobile app · admin console
