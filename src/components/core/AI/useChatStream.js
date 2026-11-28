import { useCallback, useEffect, useRef, useState } from "react"

import { streamChat } from "../../../services/operations/aiAPI"

/**
 * Chat state + streaming for the AI tutor and advisor.
 * messages: [{ role: "user"|"assistant", content, sources?, error? }]
 */
export default function useChatStream(url, extraBody = {}) {
  const [messages, setMessages] = useState([])
  const [streaming, setStreaming] = useState(false)
  const controllerRef = useRef(null)
  const extraRef = useRef(extraBody)
  extraRef.current = extraBody

  useEffect(() => () => controllerRef.current?.abort(), [])

  const updateLast = (fn) =>
    setMessages((prev) => {
      const next = [...prev]
      next[next.length - 1] = fn(next[next.length - 1])
      return next
    })

  const send = useCallback(
    (text) => {
      const content = text.trim()
      if (!content || streaming) return
      const history = [...messages.filter((m) => !m.error), { role: "user", content }]
      setMessages([...history, { role: "assistant", content: "", sources: [] }])
      setStreaming(true)

      controllerRef.current = streamChat(
        url,
        {
          ...extraRef.current,
          messages: history.map(({ role, content: c }) => ({ role, content: c })),
        },
        {
          onSources: (sources) => updateLast((m) => ({ ...m, sources })),
          onDelta: (delta) => updateLast((m) => ({ ...m, content: m.content + delta })),
          onDone: () => setStreaming(false),
          onError: (message) => {
            updateLast((m) => ({ ...m, content: m.content || message, error: !m.content }))
            setStreaming(false)
          },
        }
      )
    },
    [messages, streaming, url]
  )

  const stop = () => {
    controllerRef.current?.abort()
    setStreaming(false)
  }

  const reset = () => {
    stop()
    setMessages([])
  }

  return { messages, streaming, send, stop, reset }
}
