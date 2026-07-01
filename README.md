# md-render-demo

AI Chat Bot with SSE streaming and CSS-only auto-scroll.

## CSS-only 自动滚动到底部（无 JS）

在 AI 流式回答场景中，需要让页面始终显示最新生成的内容。传统做法是每次内容更新时调用 `scrollTo`/`scrollIntoView`，但这会导致滚动条频繁跳动，体验很差。

本项目的方案：**纯 CSS 实现，零 JS 滚动调用**。

### 核心原理

```
┌──────────────────────────┐
│  msg-3 (最旧)            │  ← 数组最后一个元素，渲染在 DOM 最末尾，显示在顶部
│  msg-2                   │
│  msg-1 (最新，流式生成中)  │  ← 数组第一个元素，渲染在 DOM 最前面，显示在底部
│  内容向上增长 ↑            │     底部边缘始终锚定容器底部
│  ═════ 滚动条稳如磐石 ════ │
└──────────────────────────┘
```

两个关键点配合：

#### 1. `flex-direction: column-reverse`

```css
.chat-messages {
  display: flex;
  flex-direction: column-reverse; /* 布局原点在底部 */
  overflow-y: auto;
}
```

flex 布局方向从下往上。子元素从容器底部开始堆放，**底部边缘天然锚定**。当某个子元素高度增加时，它只能向上扩展，不会向下挤压。

#### 2. 消息数组反转渲染

```tsx
const reversed = [...messages].reverse();
// 最新消息 → 数组第一项 → DOM 第一个子元素 → 显示在底部
```

由于 column-reverse 的布局方向，DOM 中第一个子元素出现在容器底部。所以把最新消息放在数组最前面（反转），它就永远显示在底部。

当 AI 逐字输出、消息内容不断增长时：

```
传统方案（column）：
  内容增长 → 向下挤压 → JS scrollTo 拉回 → 拉回有延迟 → 抖动

column-reverse：
  内容增长 → 向上扩展 → 底部锚点不动 → 天然稳定，无需 JS
```

### 类比

一叠纸从桌面往上堆 vs 从天花板往下挂：

- **column-reverse**：纸从桌面往上叠。新内容加在最上面的纸上，底部始终稳稳贴在桌面。
- **传统方案**：纸从天花板往下挂。每加一张纸，整串往下坠，你得用手（JS）兜住底部 —— 手会抖。

### 完整 CSS

```css
.chat-messages {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column-reverse;
  gap: 16px;
  padding: 20px 24px;
}

/* 强制滚动条始终显示（macOS 默认会隐藏） */
.chat-messages::-webkit-scrollbar {
  width: 6px;
}
.chat-messages::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}
```

### 局限

- 首次加载或切换对话时，如果历史消息很多，用户需要**向上滚动**才能看到旧消息（因为滚动条默认在底部）。这是符合预期的行为 —— 聊天应用就应该显示最新消息。
- 如果用户手动向上滚动查看历史消息，新消息到来时会被"推回"底部。如果不想这样，才需要引入 JS 判断用户是否在查看历史。
