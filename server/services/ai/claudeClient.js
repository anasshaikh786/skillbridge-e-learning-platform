/**
 * Thin wrapper around the Anthropic SDK used by every AI feature.
 *
 * - Model is configurable via AI_MODEL (defaults to Claude Opus 5.5).
 * - Server-side refusal fallbacks are enabled on models that support them,
 *   so a safety-classifier false positive is retried on a fallback model
 *   inside the same API call instead of surfacing as an error.
 * - Thinking is adaptive (the default on current models); we only stream the
 *   visible text to users.
 */
const Anthropic = require("@anthropic-ai/sdk").default

const MODEL = process.env.AI_MODEL || "claude-opus-5-5"

// Models that accept the server-side `fallbacks` parameter
const FALLBACK_MODELS = new Set([
  "claude-opus-5-5",
  "claude-opus-5",
  "claude-sonnet-5-5",
  "claude-fable-5-2",
  "claude-fable-5-1",
])
const FALLBACK_BETA = "server-side-fallback-2026-07-01"

let client = null
const getClient = () => {
  if (!process.env.ANTHROPIC_API_KEY) return null
  if (!client) client = new Anthropic({ maxRetries: 2 })
  return client
}

const aiEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY)

const aiStatus = () => ({
  enabled: aiEnabled(),
  model: aiEnabled() ? MODEL : null,
  embeddings: process.env.VOYAGE_API_KEY ? "voyage" : "bm25-only",
})

class AIUnavailableError extends Error {
  constructor() {
    super("AI features are not configured on this server")
    this.status = 503
  }
}

class AIRefusalError extends Error {
  constructor() {
    super(
      "I can't help with that request. Try rephrasing your question about the course."
    )
    this.status = 422
  }
}

const baseParams = ({ system, messages, maxTokens, effort, format }) => {
  const params = {
    model: MODEL,
    max_tokens: maxTokens,
    system,
    messages,
    output_config: { effort, ...(format ? { format } : {}) },
  }
  if (FALLBACK_MODELS.has(MODEL)) {
    params.betas = [FALLBACK_BETA]
    params.fallbacks = "default"
  }
  return params
}

/**
 * Stream a text answer. Calls onText(delta) for each text chunk.
 * Returns the final message. `signal` aborts the request when the client leaves.
 */
async function streamText({
  system,
  messages,
  onText,
  maxTokens = 8000,
  effort = "low",
  signal,
}) {
  const anthropic = getClient()
  if (!anthropic) throw new AIUnavailableError()

  const stream = anthropic.beta.messages.stream(
    baseParams({ system, messages, maxTokens, effort }),
    { signal }
  )
  for await (const event of stream) {
    if (
      event.type === "content_block_delta" &&
      event.delta.type === "text_delta"
    ) {
      onText(event.delta.text)
    }
  }
  const final = await stream.finalMessage()
  if (final.stop_reason === "refusal") throw new AIRefusalError()
  return final
}

/**
 * Ask for JSON matching `schema` (structured outputs). Returns the parsed object.
 */
async function generateJSON({
  system,
  prompt,
  schema,
  maxTokens = 16000,
  effort = "medium",
}) {
  const anthropic = getClient()
  if (!anthropic) throw new AIUnavailableError()

  const response = await anthropic.beta.messages.create(
    baseParams({
      system,
      messages: [{ role: "user", content: prompt }],
      maxTokens,
      effort,
      format: { type: "json_schema", schema },
    })
  )
  if (response.stop_reason === "refusal") throw new AIRefusalError()
  if (response.stop_reason === "max_tokens") {
    throw Object.assign(new Error("The AI response was cut off. Please try again."), {
      status: 502,
    })
  }
  const text = response.content
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("")
  return JSON.parse(text)
}

// Map SDK errors to a safe, user-facing message + HTTP status
function describeError(error) {
  if (error instanceof AIUnavailableError || error instanceof AIRefusalError) {
    return { status: error.status, message: error.message }
  }
  if (error instanceof Anthropic.RateLimitError) {
    return { status: 429, message: "The AI is busy right now. Please try again in a moment." }
  }
  if (error instanceof Anthropic.AuthenticationError) {
    console.error("Anthropic authentication failed - check ANTHROPIC_API_KEY")
    return { status: 503, message: "AI is temporarily unavailable." }
  }
  if (error instanceof Anthropic.BadRequestError) {
    console.error("Anthropic bad request:", error.message)
    return { status: 400, message: "The AI couldn't process that request." }
  }
  if (error instanceof Anthropic.APIError) {
    console.error(`Anthropic API error ${error.status}:`, error.message)
    return { status: 502, message: "AI service error. Please try again." }
  }
  if (error?.name === "AbortError" || error instanceof Anthropic.APIUserAbortError) {
    return { status: 499, message: "Request cancelled" }
  }
  console.error("AI error:", error)
  return { status: error.status || 500, message: error.message || "AI request failed" }
}

module.exports = {
  MODEL,
  aiEnabled,
  aiStatus,
  streamText,
  generateJSON,
  describeError,
  AIUnavailableError,
}
