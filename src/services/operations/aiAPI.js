import { apiConnector, errorMessage } from "../apiConnector"
import { aiEndpoints } from "../apis"
import { getStoredJSON } from "../../utils/localStorage"

export async function getAIStatus() {
  try {
    const { data } = await apiConnector("GET", aiEndpoints.STATUS_API)
    return data.data
  } catch {
    return { enabled: false }
  }
}

/**
 * POST a chat and consume the Server-Sent Events stream.
 * (EventSource can't POST or send auth headers, so we parse SSE from fetch.)
 *
 * Handlers: onSources(list), onDelta(text), onDone(), onError(message)
 * Returns an AbortController so the caller can stop generation.
 */
export function streamChat(url, body, { onSources, onDelta, onDone, onError }) {
  const controller = new AbortController()
  const token = getStoredJSON("token", null)

  ;(async () => {
    let finished = false
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      })

      if (!res.ok || !res.body) {
        let message = `Request failed (${res.status})`
        try {
          message = (await res.json()).message || message
        } catch {}
        onError?.(message)
        return
      }

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ""

      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })

        // SSE events are separated by a blank line
        let sep
        while ((sep = buffer.indexOf("\n\n")) !== -1) {
          const raw = buffer.slice(0, sep)
          buffer = buffer.slice(sep + 2)
          let event = "message"
          let data = ""
          raw.split("\n").forEach((line) => {
            if (line.startsWith("event:")) event = line.slice(6).trim()
            else if (line.startsWith("data:")) data += line.slice(5).trim()
          })
          if (!data) continue
          const payload = JSON.parse(data)
          if (event === "sources") onSources?.(payload)
          else if (event === "delta") onDelta?.(payload.text)
          else if (event === "error") {
            finished = true
            onError?.(payload.message)
          } else if (event === "done") {
            finished = true
            onDone?.()
          }
        }
      }
      if (!finished) onDone?.()
    } catch (error) {
      if (error.name === "AbortError") onDone?.()
      else onError?.("Connection lost. Please try again.")
    }
  })()

  return controller
}

export async function generateQuiz(courseId, body) {
  try {
    const { data } = await apiConnector("POST", aiEndpoints.QUIZ_API(courseId), body)
    if (!data.success) throw new Error(data.message)
    return { ok: true, quiz: data.data }
  } catch (error) {
    return { ok: false, message: errorMessage(error, "Could not generate quiz") }
  }
}

export async function courseAssist(body) {
  try {
    const { data } = await apiConnector("POST", aiEndpoints.COURSE_ASSIST_API, body)
    if (!data.success) throw new Error(data.message)
    return { ok: true, draft: data.data }
  } catch (error) {
    return { ok: false, message: errorMessage(error, "AI assistant failed") }
  }
}
