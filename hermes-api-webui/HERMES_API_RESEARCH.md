# Hermes API 调研记录

本文档整理了针对 Hermes Agent API server 与 dashboard 的调研结论，并记录当前 `hermes-api-webui` 项目的接入策略。

## 项目现状

- 当前项目是一个轻量前端壳，运行在 Vite dev server 之上。
- Hermes 请求统一通过 `vite.config.ts` 中的本地代理发出。
- 健康检查使用 `/health`。
- 模型列表使用 `/v1/models`。
- 对话模式现在支持两种：
  - `/v1/chat/completions`
  - `/v1/responses`

## Hermes 两种对话接口

### `/v1/chat/completions`

特点：

- OpenAI Chat Completions 兼容格式。
- 默认是无状态接口。
- 客户端通常需要自己发送完整 `messages`。
- Hermes 支持流式 SSE。
- 非流式和流式完成块都带 `usage`：
  - `prompt_tokens`
  - `completion_tokens`
  - `total_tokens`

Hermes 的扩展：

- 支持 `X-Hermes-Session-Id`，用于按服务端 session 延续会话。
- 支持自定义 SSE 事件 `hermes.tool.progress`。

局限：

- 不会默认返回 `context_length`、`last_prompt_tokens`、`context_percent` 之类上下文占用信息。

### `/v1/responses`

特点：

- OpenAI Responses API 兼容格式。
- 更偏向 Hermes 服务端托管上下文。
- 支持通过 `previous_response_id` 自动续接历史。
- 支持 `conversation` 命名会话，由服务端自动把会话名映射到最新 response。
- 响应 `usage` 字段为：
  - `input_tokens`
  - `output_tokens`
  - `total_tokens`

流式 SSE 事件：

- `response.created`
- `response.output_text.delta`
- `response.output_text.done`
- `response.output_item.added`
- `response.output_item.done`
- `response.completed`
- `response.failed`
- `response.incomplete`

Hermes 在 `previous_response_id` 模式下的行为：

- 客户端每轮请求只需携带新的输入和上一个 `response_id`。
- 服务端会读取 response store 中保存的 `conversation_history` 快照并继续执行。
- 工具调用和工具结果也会包含在保存的历史中。

一个直观的使用方式可以理解成：

```text
resp_1 -> resp_2 -> resp_3
```

更准确地说：

- 客户端用法像链表。
- 服务端实现更像“每个 response 节点保存一份到当前为止的完整历史快照”。

## `response_id`、`session_id`、`conversation` 的关系

### `response_id`

- `/v1/responses` 每次成功执行都会生成一个新的 `response_id`。
- 后续通过 `previous_response_id` 续接。
- `GET /v1/responses/{response_id}` 可获取这条已保存的 response。

### `session_id`

- Hermes 内部运行 agent 时有自己的 `session_id`。
- `/v1/responses` 在同一条 response chain 中会尽量复用同一个 session。
- 这个 session 主要服务于：
  - Session DB 记录
  - dashboard / sessions 页面
  - token / cost / lineage / memory / compression 相关内部能力

注意：

- `/v1/responses` 默认不会把 `session_id` 直接作为正式业务字段返回给前端。
- `/v1/chat/completions` 会通过 `X-Hermes-Session-Id` header 回显 session id。
- `/v1/responses` 主要还是围绕 `response_id` 设计。

### `conversation`

- `conversation` 是 `/v1/responses` 的一个更友好的命名会话方式。
- 例如：

```json
{"input":"hello","conversation":"my-chat"}
{"input":"follow up","conversation":"my-chat"}
```

- 服务端会自动把 `my-chat` 解析到最近一条 response，再等价地走 `previous_response_id` 续接。

## Hermes 是否管理上下文与自动压缩

结论：

- 在 `/v1/responses` + `previous_response_id` 或 `conversation` 的主路径下，Hermes 会管理多轮上下文。
- 自动上下文压缩仍然生效。

原因：

- API server 最终仍然调用同一个 `AIAgent.run_conversation(...)`。
- `AIAgent` 内部的：
  - system prompt snapshot
  - session db
  - token 计数
  - preflight compression
  - 运行中 compression
  都继续生效。

### 压缩何时发生

- 历史在进入主循环前就可能触发 preflight compression。
- 如果运行中上下文继续膨胀，也可能再次触发 compression。

### 压缩时是否有对外提示

Hermes 内部有提示，例如：

- `📦 Preflight compression: ...`
- `⟳ compacting context…`
- `🗜️ Context too large ... — compressing`

但这些主要是：

- CLI 输出
- 状态回调
- 日志

它们不是 `/v1/responses` 正式公开的标准字段或稳定 SSE 事件。

也就是说：

- Hermes 内部知道“刚刚发生了压缩”
- 但 `/v1/responses` 不会默认发一个 `response.context.compacted` 之类事件给前端

## 上下文信息是否对外开放

### 默认可以拿到的

- token usage
  - chat completions: `prompt_tokens / completion_tokens / total_tokens`
  - responses: `input_tokens / output_tokens / total_tokens`

### 默认拿不到的

- `context_length`
- `last_prompt_tokens`
- `context_percent`
- `remaining_context`
- `compression_count`

所以比较准确的说法是：

- Hermes 内部维护了上下文占用相关状态
- 但默认没有把这些状态作为稳定公开 API 暴露给普通前端

## 会话记录如何获取

### API server 侧

可用：

- `GET /v1/responses/{response_id}`

不可用：

- 没有 `GET /v1/sessions/{session_id}`
- 没有 `GET /v1/sessions/{session_id}/messages`

所以如果只接 `/v1/responses`，你能按 `response_id` 读 response，但不能直接按 `session_id` 拉完整会话。

### Dashboard / web server 侧

Hermes dashboard 自带 FastAPI web server，提供：

- `GET /api/sessions`
- `GET /api/sessions/{session_id}`
- `GET /api/sessions/{session_id}/messages`
- `GET /api/sessions/search`
- `DELETE /api/sessions/{session_id}`

这是当前最适合“本地展示某个 session 完整会话”的现成接口。

### 本地文件与数据库

Hermes 本地也持久化：

- `~/.hermes/sessions/{session_id}.jsonl`
- `state.db`

所以如果不想依赖 dashboard，也可以直接读本地数据层。

## Dashboard token 与“为什么不需要登录”

这里很容易误解。

Hermes dashboard 的 token：

- 不是传统意义上的用户登录态
- 也不是账号体系中的 access token

它更接近：

- dashboard 进程启动时临时生成的会话 token
- 注入进本地 SPA 页面
- 用于保护 `/api/*` 和 `/api/pty` 等敏感接口

所以：

- 有 token 校验
- 但没有用户名/密码登录流程
- 没有真正的用户认证体系

官方文档的核心意思是：

- dashboard 默认绑定 `127.0.0.1`
- 主要依赖 localhost 暴露范围来保证安全
- 如果你改成 `0.0.0.0`，风险会明显增加

## 当前项目的接入策略

本项目现阶段采用“双模式”接入：

- `chat_completions` 模式：
  - 保持原有 `/v1/chat/completions` 逻辑
  - 前端继续发送完整 `messages`

- `responses` 模式：
  - 新会话首轮只发送 `input`
  - 后续优先使用 `previous_response_id` 续接
  - 本地 `ChatConversation` 保存 `latestResponseId`

### 模式切换的边界

如果一条本地会话曾在 `responses` 模式下拿到 `latestResponseId`，之后又切到 `chat_completions` 模式继续聊天，那么：

- 本地消息历史会继续增长
- 但 Hermes 服务端的 response chain 不会自动知道这些 chat-completions 新增内容

因此当前项目策略是：

- 一旦会话在 `chat_completions` 模式下继续发送，就清空该会话缓存的 `latestResponseId`
- 这样之后切回 `responses` 模式时，不会错误续接到一个过时的 response chain

随后如果用户又切回 `responses`：

- 若当前会话没有 `latestResponseId`
- 前端可退回一次性传 `conversation_history`
- 等拿到新的 `response_id` 后，再继续走 `previous_response_id` 主路径

## 当前调研后的结论摘要

1. `/v1/chat/completions` 会返回 `usage`，但不会默认返回上下文占用。
2. `/v1/responses` 是 Hermes 更推荐的服务端托管上下文模式。
3. `/v1/responses` 的连续对话主键是 `response_id`，不是 `session_id`。
4. `session_id` 更偏 Hermes 内部 session / dashboard / DB 体系。
5. dashboard 能按 `session_id` 拉会话记录，但 API server `/v1/*` 不能。
6. 自动压缩在 `/v1/responses` 下仍然生效。
7. 压缩提示内部存在，但没有作为稳定公开 API 默认暴露。
8. dashboard 的 authorization token 不是“登录系统”，只是 localhost dashboard 的临时接口保护机制。

## 参考来源

- Hermes Agent 仓库
  - https://github.com/NousResearch/hermes-agent
- API server 文档
  - https://hermes-agent.nousresearch.com/docs/user-guide/features/api-server
- Web dashboard 文档
  - https://hermes-agent.nousresearch.com/docs/user-guide/features/web-dashboard
- Slash commands 文档
  - https://hermes-agent.nousresearch.com/docs/reference/slash-commands
- FAQ
  - https://hermes-agent.nousresearch.com/docs/reference/faq
