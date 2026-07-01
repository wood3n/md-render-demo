import { useState, useRef, useCallback } from 'react'

interface UseStreamMessageReturn {
  /** Current accumulated streaming content */
  content: string
  /** Whether streaming is in progress */
  isStreaming: boolean
  /** Start streaming the given full text, char by char */
  startStream: (fullText: string) => Promise<void>
}

/**
 * Simulates SSE-style streaming by emitting characters one-by-one
 * with randomized delays (30-50ms per char). No backend needed.
 */
export function useStreamMessage(): UseStreamMessageReturn {
  const [content, setContent] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const abortRef = useRef<AbortController | null>(null)

  const startStream = useCallback(async (fullText: string) => {
    // Abort any in-progress stream
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setContent('')
    setIsStreaming(true)

    for (let i = 0; i < fullText.length; i++) {
      if (controller.signal.aborted) break

      // Random delay 30-50ms to simulate realistic streaming
      const delay = 30 + Math.random() * 20
      await new Promise((resolve) => setTimeout(resolve, delay))

      if (controller.signal.aborted) break

      setContent(fullText.slice(0, i + 1))
    }

    if (!controller.signal.aborted) {
      setIsStreaming(false)
    }
  }, [])

  return { content, isStreaming, startStream }
}
