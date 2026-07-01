import { useState, useRef, useCallback } from 'react'
import { useStreamMessage } from '../hooks/useStreamMessage'
import './ChatBot.css'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  isStreaming: boolean
}

let nextId = 1

// Simulated AI responses for demo purposes
const mockResponses = [
  `React 是一个用于构建用户界面的 JavaScript 库。它的核心特点包括：

1. **组件化**：将 UI 拆分为独立、可复用的组件
2. **声明式**：React 让你以声明的方式描述 UI 状态
3. **虚拟 DOM**：通过虚拟 DOM 实现高效的 UI 更新
4. **单向数据流**：数据从父组件流向子组件，使应用行为可预测

React 使用 JSX 语法，让你可以在 JavaScript 中编写类似 HTML 的标记。它非常适合构建单页应用（SPA）和复杂的交互式界面。`,

  `TypeScript 是 JavaScript 的超集，添加了静态类型系统。它的主要优势：

- **类型安全**：在编译时捕获类型错误，减少运行时 bug
- **更好的 IDE 支持**：智能提示、自动补全、重构工具
- **自文档化**：类型定义即文档，提高代码可读性
- **渐进式采用**：可以逐步为 JS 项目添加类型

配合 React 使用时，TypeScript 能为 props、state 和事件处理提供完整的类型检查，大幅提升开发体验和代码质量。`,

  `这是一个很好的问题！让我详细解释一下 SSE（Server-Sent Events）和 WebSocket 的区别：

| 特性 | SSE | WebSocket |
|------|-----|-----------|
| 方向 | 单向（服务器→客户端） | 双向 |
| 协议 | HTTP | WS/WSS |
| 自动重连 | ✅ 内置 | ❌ 需手动实现 |
| 实现复杂度 | 简单 | 较复杂 |

总的来说，如果你的应用只需要服务器向客户端推送数据（如 AI 流式回答、股票行情、通知），SSE 是更简单的选择。需要双向实时通信时再用 WebSocket。`,
]

function getRandomResponse(): string {
  return mockResponses[Math.floor(Math.random() * mockResponses.length)]
}

export default function ChatBot() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const { content: streamContent, isStreaming, startStream } = useStreamMessage()
  const inputRef = useRef<HTMLInputElement>(null)
  const streamingIdRef = useRef<string | null>(null)

  // Update the streaming message content whenever streamContent changes
  const displayMessages = messages.map((msg) => {
    if (msg.id === streamingIdRef.current && isStreaming) {
      return { ...msg, content: streamContent }
    }
    return msg
  })

  // Reverse for column-reverse layout (newest first in DOM = appears at bottom)
  const reversedMessages = [...displayMessages].reverse()

  const handleSend = useCallback(async () => {
    const text = input.trim()
    if (!text || isStreaming) return

    setInput('')

    const userMsg: Message = {
      id: String(nextId++),
      role: 'user',
      content: text,
      isStreaming: false,
    }

    const assistantId = String(nextId++)
    const assistantMsg: Message = {
      id: assistantId,
      role: 'assistant',
      content: '',
      isStreaming: true,
    }

    setMessages((prev) => [...prev, userMsg, assistantMsg])
    streamingIdRef.current = assistantId

    const response = getRandomResponse()
    await startStream(response)

    // Streaming done — finalize the message
    setMessages((prev) =>
      prev.map((m) =>
        m.id === assistantId
          ? { ...m, content: response, isStreaming: false }
          : m,
      ),
    )
    streamingIdRef.current = null
  }, [input, isStreaming, startStream])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="chat-container">
      <header className="chat-header">
        <h1>AI Chat Bot</h1>
        <span className="chat-status">在线</span>
      </header>

      <div className="chat-messages">
        {reversedMessages.length === 0 && (
          <div className="chat-empty">
            <div className="chat-empty-icon">💬</div>
            <p>发送一条消息开始对话</p>
          </div>
        )}
        {reversedMessages.map((msg) => (
          <div
            key={msg.id}
            className={`message-row ${msg.role === 'user' ? 'message-user' : 'message-assistant'}`}
          >
            <div className="message-avatar">
              {msg.role === 'user' ? '👤' : '🤖'}
            </div>
            <div className={`message-bubble ${msg.role}`}>
              {msg.isStreaming && !msg.content ? (
                <span className="streaming-indicator">
                  <span className="dot" />
                  <span className="dot" />
                  <span className="dot" />
                </span>
              ) : (
                <div className="message-content">{msg.content}</div>
              )}
              {msg.isStreaming && msg.content && (
                <span className="cursor-blink">▍</span>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="chat-input-area">
        <input
          ref={inputRef}
          className="chat-input"
          type="text"
          placeholder="输入你的问题..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isStreaming}
        />
        <button
          className="chat-send-btn"
          onClick={handleSend}
          disabled={isStreaming || !input.trim()}
        >
          发送
        </button>
      </div>
    </div>
  )
}
