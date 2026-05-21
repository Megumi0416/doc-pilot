# Hermes WebUI 连接说明

## 架构概览

```
浏览器                        Vite Dev Server                  Hermes API
┌──────────┐    fetch()      ┌────────────────┐   proxy       ┌──────────────┐
│  App.tsx  │ ─────────────→ │ /__hermes_proxy__/* │ ──────────→ │  :7891 (默认) │
│  React    │                │ (vite.config.ts) │ ←────────── │  或自定义端口  │
└──────────┘                └────────────────┘   x-hermes-target │
                                                        header   └──────────────┘
```

Vite 开发服务器通过 `x-hermes-target` header 将 `/__hermes_proxy__/*` 路径转发到 Hermes API，绕过浏览器跨域限制。

## 核心接口

| 接口 | 用途 | 调用时机 |
|------|------|---------|
| `GET /health` | 连接检测 | 点击"检测"按钮 |
| `GET /v1/models` | 拉取模型列表 | 连接/刷新时 |
| `POST /v1/chat/completions` | 流式聊天 (Chat 模式) | 发送消息时 |
| `POST /v1/responses` | 流式聊天 (Responses 模式) | 发送消息时 |
| `GET /api/responses/{id}/context` | 获取上下文窗口完整信息 | 流式响应完成后 |

## 关键参数：`store: true`

**Responses 模式请求体必须包含 `store: true`**，否则：
- 流式 `response.completed` 事件的 `usage` 中不会包含 `context_window` / `context_used` / `context_usage_pct`
- 后续调用 `/api/responses/{id}/context` 返回的 `context_window` 和 `usage.turn` 全部为 null

参考 `plugin/business_api_chat.py` 第 139–142 行：
```python
payload: dict[str, Any] = {
    "input": message,
    "store": True,   # 必须
}
```

WebUI 在 `src/lib/hermes.ts` 的 `streamHermesResponse()` 中已加入此参数。

## 上下文窗口信息流

```
POST /v1/responses {store:true, stream:true}
        │
        ▼  SSE stream
    ┌─────────────────────────────┐
    │ event: response.completed   │
    │ "usage": {                  │  ← 仅含基础 token 数，不含 context_window
    │   "input_tokens": 50,       │     (Hermes 流式响应的限制)
    │   "output_tokens": 39,      │
    │   "total_tokens": 12764     │
    │ }                           │
    └─────────────────────────────┘
        │
        │  流式完成后异步调用（不阻塞 UI）
        ▼
    GET /api/responses/{id}/context
        │
        ▼
    ┌─────────────────────────────────────────┐
    │ "usage": {                              │
    │   "turn": {                             │
    │     "prompt_tokens": 12721,             │ ← 实际输入（含缓存）    │     "completion_tokens": 54,             │
    │     "context_window": 204800,           │ ← 上下文窗口总量
    │     "context_used": 12721,              │ ← 当前已用
    │     "context_usage_pct": 6.2,           │ ← 占用百分比
    │     "cache_read_tokens": 0,             │ ← 缓存读取
    │     "cache_write_tokens": 12671,        │ ← 缓存写入
    │     "reasoning_tokens": 0               │
    │   },                                    │
    │   "session_total": { ... }              │ ← 会话累计用量
    │ },                                      │
    │ "context_window": {                     │
    │   "total": 204800,                      │
    │   "used": 12721,                        │
    │   "usage_pct": 6.2,                     │
    │   "compression_count": null             │ ← 压缩次数
    │ }                                       │
    └─────────────────────────────────────────┘
```

`fetchContextWindowInfo()` (hermes.ts) 从 `usage.turn` 读取上下文字段，从 `context_window` 读取 `compression_count`，合并写入 `message.usage`，驱动圆圈指示器和上下文详情弹窗。

## 数据流：ChatMessage.usage

```typescript
UsageStats {
  // 来自 SSE stream (response.completed)
  promptTokens: number     // 流式返回的 input_tokens
  completionTokens: number // output_tokens
  totalTokens: number

  // 来自 /api/responses/{id}/context 的 usage.turn
  contextWindow?: number
  contextUsed?: number
  contextUsagePct?: number
  compressionCount?: number | null
  cacheReadTokens?: number
  cacheWriteTokens?: number
  reasoningTokens?: number

  // 来自 /api/responses/{id}/context 的 usage.session_total
  sessionInputTokens?: number
  sessionOutputTokens?: number
  sessionTotalTokens?: number
  sessionCacheReadTokens?: number
  sessionCacheWriteTokens?: number
  sessionApiCallCount?: number
  sessionEstimatedCostUsd?: number
  sessionModel?: string
}
```

## SSE 事件处理

`streamHermesResponse()` 解析以下 SSE 事件：

| 事件 | 处理 |
|------|------|
| `response.created` | 提取 `response.id` → `onResponseId` |
| `response.output_text.delta` | 提取 `delta` → `onContentDelta` |
| `response.output_item.added` | 工具调用开始 → `onToolProgress` |
| `response.output_item.done` | 工具调用完成 → `onToolCallDelta` |
| `response.completed` | 提取 `response.id` 和 `response.usage` → `onResponseId` + `onUsage` |
| `response.failed` / `response.incomplete` | 同上，标记结束状态 |

## 相关文件

- `src/lib/hermes.ts` — API 客户端、SSE 解析、类型标准化
- `src/App.tsx` — 主应用状态、上下文指示器、对话框控制
- `src/components/context-usage-dialog.tsx` — 上下文详情弹窗
- `src/types.ts` — `UsageStats` 类型定义
- `plugin/business_api_chat.py` — Python 版参考实现
