# Hermes API WebUI 分析文档

> 基于 `hermes-api-webui` Demo 项目分析，用于后续系统性升级参考。

## 项目概览

基于 **Vite + React 19 + TailwindCSS 4** 的单页聊天应用，作为 Hermes 架构升级后的前端 Demo。

| 文件 | 作用 |
|------|------|
| `src/lib/hermes.ts` | API 客户端层，所有 HTTP/SSE 调用 |
| `src/App.tsx` | 主应用（1500+ 行），全部 UI 和状态逻辑 |
| `src/types.ts` | 完整 TypeScript 类型定义 |
| `src/components/message-card.tsx` | 消息渲染（文件标签、工具调用、推理、用量） |
| `src/components/context-usage-dialog.tsx` | 上下文窗口和 Token 用量弹窗 |
| `vite.config.ts` | 开发代理插件，`/__hermes_proxy__` 统一入口 |

---

## 1. 统一代理架构

前端不直连后端，所有请求通过 Vite 代理：

```
浏览器 → fetch('/__hermes_proxy__/<path>')
  → 读取 x-hermes-target 头决定上游地址
  → 转发响应流回浏览器
```

**关键 Header**: `x-hermes-target` 指定实际后端地址，`Authorization: Bearer <token>` 认证。

---

## 2. API 端点汇总

| 方法 | 端点 | 功能 |
|------|------|------|
| `GET` | `/health` | 健康检查 |
| `GET` | `/v1/models` | 获取模型列表 |
| `POST` | `/v1/chat/completions` | 流式对话（chat_completions 模式） |
| `POST` | `/v1/responses` | 流式对话（responses 模式，**推荐**） |
| `GET` | `/api/responses/{id}/context` | 上下文窗口 + 会话统计 |
| `POST` | `/api/files` | 文件上传（multipart/form-data） |
| `GET` | `/api/files?path=&file_name=` | 文件下载 |

---

## 3. 两种 API 模式

### chat_completions 模式（无状态）

```json
POST /v1/chat/completions
{
  "messages": [{ "role": "user", "content": "..." }],
  "model": "hermes-agent",
  "stream": true
}
```

每次发送完整消息历史，无内置上下文追踪。

### responses 模式（有状态，核心升级方向）

```json
POST /v1/responses
{
  "input": "用户消息",
  "model": "hermes-agent",
  "store": true,
  "stream": true,
  "previous_response_id": "resp_xxx"
}
```

- `store: true` — **必须**，启用上下文追踪
- `previous_response_id` — 对话连续性，服务端维护对话状态

---

## 4. 文件传输协议

### 上传

```
POST /api/files (multipart/form-data)
  file: <binary>
  target_path: "/opt/workspace/chat-xxx"
  overwrite: "true"|"false"
```

返回: `{ file_id, filename, path, size }`

### 文件标签协议

助手回复中内联 `[file]filename.ext[/file]` 标记，前端正则解析后渲染为可点击下载的按钮。

### 下载

```
GET /api/files?path=/opt/workspace&file_name=123.txt
```

返回 blob，通过临时 `<a>` 元素触发下载。

---

## 5. 上下文查看机制（统一端口核心设计）

通过 **两阶段加载** 实现对话与上下文查看的统一：

### 同步阶段（SSE 流内）

`response.completed` 事件提供基础用量（input_tokens, output_tokens, total_tokens）。

### 异步阶段（非阻塞）

流结束后调用 `GET /api/responses/{responseId}/context` 补充详细上下文：

```json
{
  "usage": {
    "turn": {
      "prompt_tokens", "completion_tokens", "context_window",
      "context_used", "context_usage_pct", "cache_read_tokens",
      "cache_write_tokens", "reasoning_tokens", "compression_count"
    },
    "session_total": {
      "input_tokens", "output_tokens", "total_tokens",
      "cache_read_tokens", "cache_write_tokens", "reasoning_tokens",
      "api_call_count", "estimated_cost_usd", "model"
    }
  }
}
```

---

## 6. SSE 流式协议

全部流式传输使用 **Server-Sent Events**（无 WebSocket）。

解析逻辑：
1. 检查 `Content-Type`，`application/json` 则为非流式回退
2. 按 `\n\n` 分割 SSE 事件块
3. 提取 `event:` 行和 `data:` 行
4. JSON 解析后分发到回调

### 关键 SSE 事件类型

- `response.created` / `response.completed` / `response.failed`
- `response.output_text.delta`（文本增量）
- `response.output_item.added/done`（工具调用项）
- `hermes.tool.progress`（Hermes 自定义工具进度事件）

---

## 7. 核心类型结构

```typescript
interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  reasoning?: string;
  toolCalls: ToolCallItem[];
  usage?: UsageStats;
}

interface ToolCallItem {
  id: string;
  name: string;
  argumentsText: string;
  status: 'pending' | 'running' | 'complete' | 'error';
  preview?: string;
  anchorOffset?: number;
}

interface UploadedFile {
  id: string;
  name: string;
  serverPath: string;
  size: number;
}
```

---

## 8. 状态持久化

全部状态存储在 `localStorage` 的 `hermes-chat-ui:v1` 键下，包括：对话列表、API 地址、API Key、当前对话 ID、工作区路径等。

---

## 升级关键点

1. **`store: true`** 是 responses 模式上下文追踪的开关，必须保留
2. **`previous_response_id` 链** 实现服务端对话连续性
3. **文件标签协议** `[file]...[/file]` 是前后端文件引用的契约
4. **`/api/responses/{id}/context`** 是上下文详情端点，异步非阻塞
5. **代理设计** `/__hermes_proxy__` + `x-hermes-target` 是浏览器 CORS 的绕过方案
