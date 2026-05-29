# Agent-Hermes 架构

> 本文档描述 Admin 端与 Hermes Agent 的完整集成架构。

## 整体架构

```
┌─────────────────────┐         ┌──────────────────────┐         ┌──────────────────┐
│   Admin 前端         │         │   Spring Boot 后端     │         │   Hermes (远程)    │
│   (React)           │         │                      │         │                  │
│                     │         │                      │         │                  │
│ Agent管理页 ────────┼─────►   │ AgentInstanceController│────►   │ GET  /health     │
│ CRUD + 健康检测      │         │  → AgentInstanceService │         │ GET  /v1/models  │
│                     │         │  → HermesAgentClient   │         │                  │
│                     │         │                      │         │                  │
│ Agent调试页 ────────┼─────►   │ AgentDebugController  │────►   │ POST /v1/responses│
│ 对话 + 流式聊天      │         │  → AgentDebugService   │         │ GET  /api/responses│
│ 文件上传/下载        │         │  → HermesAgentClient   │         │ /{id}/context    │
│                     │         │                      │         │                  │
│                     │         │ AgentFileController   │────►   │ POST /api/files  │
│                     │         │  → 代理转发到 Hermes    │         │ GET  /api/files  │
│                     │         │                      │         │                  │
│ Agent用量统计 ──────┼─────►   │ AgentUsageStatsController│      │                  │
│ 聚合查询             │         │  → AgentUsageStatsService│       │                  │
│                     │         │  (仅查询本地数据库)     │         │                  │
└─────────────────────┘         └──────────────────────┘         └──────────────────┘
```

## 四层核心转发

### 1. 健康检测

| 路由 | `POST /api/admin/agent/instance/check` |
|------|------|
| 后端 | `AgentInstanceService.executeHealthCheck()` |
| 转发 | `HermesAgentClient.checkHealth()` → `GET {baseUrl}/health` |
| 返回 | 健康状态 + 延迟 + 消息，写入 `agent_instance` 表和 `agent_instance_health_log` |

### 2. 模型列表

| 路由 | `GET /api/admin/agent/instance/models?id=...` |
|------|------|
| 后端 | `AgentInstanceService.listInstanceModels()` |
| 转发 | `HermesAgentClient.listModels()` → `GET {baseUrl}/v1/models` |
| 返回 | 模型列表（`id` + `label`），同时缓存到 `last_models_json` |

### 3. 流式对话

| 路由 | `POST /api/admin/agent/chat/stream` (SSE) |
|------|------|
| 后端 | `AgentDebugService.streamChat()` |
| 转发 | `HermesAgentClient.streamResponse()` → `POST {baseUrl}/v1/responses` |
| 请求 | `AgentChatStreamDTO { conversationId, message, agentInstanceId, model, temporarySystemPrompt }` |

**流式流程**：
1. 创建/获取 conversation → 保存用户消息 → 构建 `HermesResponseStreamRequest`
2. 调用 Hermes `/v1/responses`（`store: true`, `previous_response_id`）
3. 通过 `StreamingResponseBody` 将 SSE 事件逐块转发到前端
4. 流式结束后：
   - 保存助手消息（content, reasoningContent, toolCallsJson, tokens）
   - **同步调用** Hermes `/api/responses/{responseId}/context` 获取 `contextLength` 和 `contextUsagePercent`
   - 更新 conversation 的累计 Token 计数
   - 持久化 `AgentResponseUsage` 记录（用于计费）
   - 转发 `agent.context_usage` 和 `[DONE]` 事件

**SSE 事件**：

| 事件名 | 说明 |
|--------|------|
| `response.output_text.delta` | 文本增量（Hermes 原生，直接转发） |
| `response.output_item.added/done` | 工具调用生命周期（直接转发） |
| `hermes.tool.progress` | 自定义工具进度事件（直接转发） |
| `response.completed/failed` | 流式结束事件（直接转发） |
| `agent.context_usage` | 上下文和用量统计（后端生成，包含 contextLength/contextUsagePercent/token 计数） |
| `agent.error` | 错误信息（后端生成） |
| `data: [DONE]` | 流式完成标记（后端生成） |

### 4. 文件传输

| 路由 | `POST /api/admin/agent/files/upload` (multipart) |
|------|------|
| 后端 | `AgentFileController.upload()` |
| 转发 | 构建 multipart body → `POST {baseUrl}/api/files` |

| 路由 | `GET /api/admin/agent/files/download?agentInstanceId=&path=&file_name=` |
|------|------|
| 后端 | `AgentFileController.download()` |
| 转发 | `GET {baseUrl}/api/files?path=&file_name=` → 流式转发响应体 |

## 数据库实体

### AgentInstance (`agent_instance`)

Agent 实例配置，一个实例 = 一个 Hermes 连接。

| 字段 | 说明 |
|------|------|
| `base_url` | Hermes API 基础地址（如 `http://127.0.0.1:7891`） |
| `api_key_cipher` | 加密后的 API Key（AES-256-GCM） |
| `api_key_mask` | 脱敏展示值（如 `sk-***xxxx`） |
| `workspace_path` | 工作目录路径（Hermes 端文件系统路径，文件传输用） |
| `model_name` / `default_model` | 模型名称快照 |
| `model_api_mode` | API 模式（目前固定 `RESPONSES`） |
| `model_context_length` | 上下文窗口长度 |
| `input/output/cache_read/cache_write_credit_per_1k_tokens` | 积分费率 |
| `system_prompt` | 系统提示词（调试时作为 instructions 传入） |
| `health_status` | 健康状态（`ONLINE`/`OFFLINE`/`ERROR`/`UNKNOWN`） |

### AgentConversation (`agent_conversation`)

对话会话。

| 字段 | 说明 |
|------|------|
| `owner_type` / `owner_id` | 归属（`ADMIN`/`WEB_USER` + 用户 ID） |
| `scene` | 场景（`ADMIN_DEBUG`/`WEB_CHAT`） |
| `agent_instance_id` | 使用的 Agent 实例 |
| `latest_response_id` | 最近 Hermes 响应 ID（用于 `previous_response_id` 链式调用） |
| `logical_root_session_id` / `logical_tip_session_id` | Hermes logical session |
| `total_input/output/total/cache_read/cache_write_tokens` | 累计 Token 计数 |
| `message_count` | 消息数量 |

### AgentMessage (`agent_message`)

单条消息。

| 字段 | 说明 |
|------|------|
| `conversation_id` | 所属会话 |
| `role` | `user` 或 `assistant` |
| `content` | 主文本内容（可能包含 `[file]...[/file]` 标签） |
| `reasoning_content` | 推理/思考过程 |
| `tool_calls_json` | 工具调用 JSON 数组 |
| `response_id` / `previous_response_id` | Hermes 响应 ID |
| `input/output/total/cache_read/cache_write/reasoning_tokens` | 本次 Token |
| `context_length` / `context_usage_percent` | 上下文窗口信息 |
| `raw_stream_response_usage_json` | 原始用量 JSON（调试用） |

### AgentResponseUsage (`agent_response_usage`)

用量记录，用于计费和统计。

| 字段 | 说明 |
|------|------|
| `conversation_id` / `request_message_id` / `assistant_message_id` | 关联 |
| `response_id` | Hermes 响应 ID |
| 所有 Token 字段（本次 + 会话累计） | 同 AgentMessage |
| `billing_status` | `PENDING` / `PROCESSED` |
| `usage_source` / `usage_status` | 来源和状态 |

## 后端组件

### HermesAgentClient (`infra/agent/HermesAgentClient.java`)

HTTP 客户端，负责与远端 Hermes 交互。

| 方法 | Hermes 端点 | 说明 |
|------|------------|------|
| `checkHealth()` | `GET {baseUrl}/health` | 健康检测 |
| `listModels()` | `GET {baseUrl}/v1/models` | 获取模型列表 |
| `streamChat()` | `POST {baseUrl}/v1/chat/completions` | 流式对话（旧模式，少用） |
| `streamResponse()` | `POST {baseUrl}/v1/responses` | 流式对话（responses 模式，主流） |

**SSE 解析**（`HermesStreamCapture`）：
- 解析 `response.*` 事件 → 提取文本、工具调用、响应 ID、状态、用量
- 解析 `hermes.tool.progress` 自定义事件 → 工具进度
- 解析 `response.completed` → 提取最终用量

### AgentFileController (`admin/controller/AgentFileController.java`)

文件传输代理，将请求转发到 Hermes 端。

**上传**：前端 multipart → 后端构建 multipart body → 转发到 Hermes → 解析 JSON 响应
**下载**：前端 GET → 后端转发 GET → 流式转发 Hermes 响应体

### AgentApiKeyCipher (`infra/agent/AgentApiKeyCipher.java`)

AES-256-GCM 加密/解密 API Key，密钥通过 `AGENT_API_KEY_SECRET` 环境变量配置。

## 前端组件

### AgentManagementPage (`/agent/agents`)

实例管理：列表、创建、编辑、删除、启用/禁用、健康检测。

### AgentDebugPage (`/agent/agent-debug`)

调试控制台：会话管理、流式对话、文件上传下载、上下文用量查看。

**消息渲染**（`MessageCard.tsx`）：
- 解析 `[file]filename.ext[/file]` 标签 → 渲染为可点击下载按钮
- 按 `anchorOffset` 将工具调用内联插入文本流
- 使用 `Streamdown` 渲染 Markdown

**文件上传流程**：
1. 用户选择文件 → 调用 `uploadAgentFile()` → POST 到后端 `/api/admin/agent/files/upload`
2. 后端转发到 Hermes `/api/files` → 返回 `{ filename, path, size }`
3. 前端将文件信息追加到消息内容：`用户已上传文件report.pdf至/opt/workspace/chat-xxx目录\n实际消息`
4. 发送消息到 Hermes，Hermes 读取工作区文件

**文件下载流程**：
1. 消息中解析 `[file]...[/file]` 标签 → 点击按钮
2. 调用 `downloadAgentFile()` → GET 到后端 `/api/admin/agent/files/download`
3. 后端转发到 Hermes `/api/files?path=&file_name=` → 流式返回文件 → 浏览器下载

## 文件标签协议

```
Hermes 返回内容: "这是报告[file]report.pdf[/file]，请查收。"
                      ↓ MessageCard 解析
用户看到的内容:  这是报告 [📄 report.pdf]，请查收。
```

`[file]` 标签是前后端的契约，Hermes 在回复中嵌入文件引用，前端 MessageCard 组件负责解析并渲染为下载按钮。

## 安全

1. **API Key 加密**：AES-256-GCM，密钥环境变量
2. **文件路径安全**：后端转发时做路径净化（`sanitizePathSegment`），但不做 workspace 包含校验（由 Hermes 端负责）
3. **JWT 认证**：所有 Admin 接口走 Spring Security JWT

## 数据库迁移

| 文件 | 说明 |
|------|------|
| `V18__add_agent_instance_management.sql` | 初始建表 |
| `V17__init_agent_conversation.sql` | 会话表 |
| `V22__add_agent_credit_billing.sql` | 积分计费 |
| `V23__add_agent_model_name_snapshot.sql` | 模型快照 |
| `V24__drop_dashboard_columns.sql` | 删除 Dashboard 字段 |
| `V25__add_workspace_path_to_agent_instance.sql` | 新增 workspace_path |
