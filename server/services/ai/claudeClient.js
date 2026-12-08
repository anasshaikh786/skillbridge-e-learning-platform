/**
 * Small wrapper around the Anthropic SDK, used by every AI feature.
 * The model can be changed with the AI_MODEL environment variable.
 */
const Anthropic = require("@anthropic-ai/sdk").default

const MODEL = process.env.AI_MODEL || "claude-opus-5-5"

let client = null
const getClient = () => {
  if (!client) client = new Anthropic() // reads ANTHROPIC_API_KEY from the environment
  return client
}

const aiEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY)

const aiStatus = () => ({ enabled: aiEnabled(), model: aiEnabled() ? MODEL : null })

// An error whose message is safe to show to the user
const userError = (status, message) => Object.assign(new Error(message), { status, userFacing: true })

/**
 * Stream an answer from Claude. onText(text) is called for each new piece of text.
 * `signal` lets us cancel the request if the user closes the chat.
 */
async function streamText({ system, messages, onText, signal }) {
  const stream = getClient().messages.stream(
    { model: MODEL, max_tokens: 4000, system, messages },
    { signal }
  )
  stream.on("text", onText)
  await stream.finalMessage()
}

/**
 * Ask Claude for a JSON answer and parse it.
 * The prompt must describe the exact JSON shape we want back.
 */
async function generateJSON({ system, prompt }) {
  const response = await getClient().messages.create({
    model: MODEL,
    max_tokens: 8000,
    system: `${system}\n\nReply with only valid JSON. No markdown, no explanation.`,
    messages: [{ role: "user", content: prompt }],
  })

  const text = response.content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("")
    // In case the model wraps the JSON in ```json ... ```
    .replace(/^```(?:json)?\s*|\s*```$/g, "")
    .trim()

  try {
    return JSON.parse(text)
  } catch {
    throw userError(502, "The AI returned an unexpected answer. Please try again.")
  }
}

// Turn any error into an HTTP status and a message that is safe to show
function describeError(error) {
  if (error.userFacing) return { status: error.status, message: error.message }
  if (error.name === "AbortError" || error instanceof Anthropic.APIUserAbortError) {
    return { status: 499, message: "Request cancelled" }
  }
  if (error instanceof Anthropic.RateLimitError) {
    return { status: 429, message: "The AI is busy right now. Please try again in a moment." }
  }
  console.error("AI error:", error.message)
  return { status: 500, message: "AI request failed. Please try again." }
}

module.exports = { MODEL, aiEnabled, aiStatus, userError, streamText, generateJSON, describeError }
