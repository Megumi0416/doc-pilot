# Admin Agent Responses 与 Dashboard 用量记录方案

创建日期：2026-04-29
最后更新：2026-04-29
影响范围：`spring-backend/`、`admin-frontend/`、`hermes-api-webui/`、`docs/`

## 1. 背景

`hermes-api-webui/` 小 demo 已经新增两块关键能力：

- 通过 Hermes `/v1/responses` 进行多轮对话，使用 `response_id` / `previous_response_id` 续接上下文
- 通过 Hermes dashboard 的 `context-usage` 插件 API 按 `response_id` 查询模型调用用量、上下文占用和会话累计用量

admin 后台当前已有 Agent 管理和 Agent 调试台，但调试链路仍停留在 `/v1/chat/completions` 模式。本次更新需要把 admin 的 Agent 调试切到 demo 已验证的 `/v1/responses` + dashboard 查询模式，并为后续订单计费留下可信、可审计的 token 用量记录。

## 2. 当前后端消息存储结论

### 2.1 是否已经处理 `/v1/responses`

当前没有。

admin 前端调用的是：

- `POST /api/admin/agent/chat/stream`

后端 `AgentDebugServiceImpl.streamChat` 会构造 `HermesChatStreamRequest`，最终由 `HermesAgentClient.streamChat` 调用：

- `POST {agent_instance.base_url}/v1/chat/completions`

因此当前 admin Agent 调试并未调用 Hermes `/v1/responses`，也没有解析 `response.created`、`response.completed`、`response.usage` 等 Responses 事件。

### 2.2 当前消息如何落库

当前一轮对话会写入两条 `agent_message`：

1. 请求开始前先写入用户消息
   - `conversation_id`
   - `role = user`
   - `content`
   - `agent_instance_id`
   - `agent_instance_name_snapshot`
   - `message_order`

2. 上游流结束后写入助手消息
   - `conversation_id`
   - `role = assistant`
   - `content`
   - `reasoning_content`
   - `tool_calls_json`
   - `agent_instance_id`
   - `agent_instance_name_snapshot`
   - `model`
   - `error_message`
   - `message_order`

会话表 `agent_conversation` 只维护：

- 归属人、场景、标题
- 最近使用模型
- 最近使用 Agent 实例
- 消息数量
- 最后消息时间

### 2.3 当前是否存了 Hermes `resp id`

没有。

当前 `agent_message` 表没有 `response_id`、`previous_response_id`、`api_mode`、`usage` 相关字段，`HermesStreamCapture` 也只捕获文本、推理文本和工具调用快照。

### 2.4 当前是否存了 token 用量

没有。

虽然 `/v1/chat/completions` 的完成块可能带 `usage`，但当前后端没有解析并持久化：

- 输入 token
- 输出 token
- 总 token
- 缓存读取 token
- 缓存写入 token
- 推理 token
- 会话累计 token

这意味着当前 `agent_message` 只能作为聊天记录，不足以作为订单计费依据。

## 3. Demo 中需要复刻的模式

admin 端应对齐 `hermes-api-webui/` 的主路径：

1. 新会话首次调用 `/v1/responses`
   - 请求体包含 `input`、`model`、`stream: true`
   - 如果没有 `previous_response_id` 且已有本地历史，可临时携带 `conversation_history`

2. 后续调用优先使用 `previous_response_id`
   - 每轮助手响应都会产生新的 `response.id`
   - 会话记录保存最新 `response_id`
   - 下一轮请求使用上一轮的 `response_id` 续接

3. 流式解析 Responses 事件
   - `response.created`：提取 `response.id`
   - `response.output_text.delta`：追加助手文本
   - `response.output_item.added` / `response.output_item.done`：映射工具调用
   - `response.completed` / `response.failed` / `response.incomplete`：提取最终 `response.id` 与 Responses 原始 `response.usage`

4. 拿到 `response_id` 后调用 dashboard 插件
   - `GET {dashboard_base_url}/api/plugins/context-usage/by-response/{response_id}`
   - 使用 dashboard report 中的模型调用 usage 作为计费级单次用量
   - 使用 dashboard report 中的 session / logical usage 与缓存读写信息作为会话累计参考
   - 使用 `context` 展示上下文窗口压力

补充口径：

- Hermes `/v1/responses` 本身会带 `usage`
- 当前观察到的形态只有 `input_tokens`、`output_tokens`、`total_tokens`
- 这组 usage 更像 Hermes Agent response/session 口径，不包含缓存读取、缓存写入等账单要素
- 因此它不能作为订单计费主依据，只能作为调试展示、链路排查和 dashboard 不可用时的降级参考

## 4. 本次目标与边界

### 4.1 本次目标

- Agent 实例新增 dashboard 端点配置
- admin Agent 调试支持 `/v1/responses`
- 每条助手响应保存 Hermes `response_id`
- 每次 response 保存 dashboard 归因后的单次模型调用 token 消耗
- 每次 response 保存截至本次 response 的会话累计 token 消耗
- 单次与累计用量均需要覆盖输入、输出、缓存读取、缓存写入
- 保存 dashboard 原始报告，便于未来补偿、审计和计费复核
- 前端调试页展示 response id、单次用量、会话累计和上下文压力

### 4.2 本次不做

- 不实现远程配置下发，只预留 dashboard 端点
- 不实现真实订单扣费
- 不改业务端 `web-frontend`
- 不把 admin 的 Agent 登录态、菜单或权限模型复用到业务端
- 不直接从前端访问 dashboard，admin 端统一通过 Spring Boot 后端代理

## 5. 数据模型设计

### 5.1 Agent 实例扩展

在 `agent_instance` 上新增 dashboard 配置。

建议字段：

- `dashboard_base_url`：Hermes dashboard API 基础地址，例如 `http://127.0.0.1:9119`
- `dashboard_api_key_cipher`：dashboard API Key 加密值，可为空
- `dashboard_api_key_mask`：dashboard API Key 脱敏展示值，可为空
- `last_dashboard_checked_at`：最近 dashboard 检测时间
- `last_dashboard_latency_ms`：最近 dashboard 检测延迟
- `last_dashboard_message`：最近 dashboard 检测说明

说明：

- dashboard API 文档建议外部集成使用 `Authorization: Bearer <API_SERVER_KEY>`
- demo 中 dashboard key 与 Hermes API key 是两项配置，admin 也应支持独立配置
- `dashboard_base_url` 不加密，便于排查；key 必须加密保存
- 后续远程配置可复用 `dashboard_base_url`，本次只做字段与上下文查询

### 5.2 会话表扩展

在 `agent_conversation` 上保留会话级快速状态。

建议字段：

- `api_mode`：当前会话协议，建议默认 `RESPONSES`
- `latest_response_id`：最近一次成功拿到的 Hermes `response_id`
- `latest_dashboard_session_id`：最近解析到的 live session id
- `logical_root_session_id`：逻辑会话根 session id
- `logical_tip_session_id`：逻辑会话当前 tip session id
- `total_input_tokens`：本系统累计输入 token
- `total_output_tokens`：本系统累计输出 token
- `total_tokens`：本系统累计总 token
- `total_cache_read_tokens`：本系统累计缓存读取 token
- `total_cache_write_tokens`：本系统累计缓存写入 token
- `total_reasoning_tokens`：本系统累计推理 token

说明：

- 会话表字段用于列表展示和快速读取
- 计费不要只依赖会话表，因为它是可变汇总值
- 准确计费以 `agent_response_usage` 的逐条响应记录为准

### 5.3 消息表扩展

在 `agent_message` 上保存与助手消息展示强相关的字段。

建议字段：

- `api_mode`
- `response_id`
- `previous_response_id`
- `response_status`
- `input_tokens`
- `output_tokens`
- `total_tokens`
- `cache_read_tokens`
- `cache_write_tokens`
- `reasoning_tokens`
- `conversation_input_tokens`
- `conversation_output_tokens`
- `conversation_total_tokens`
- `conversation_cache_read_tokens`
- `conversation_cache_write_tokens`
- `context_length`
- `context_usage_percent`
- `usage_status`

说明：

- 这些字段方便会话详情页直接展示
- 用户消息通常不写 `response_id` 和 usage
- 助手消息与 Hermes response 一一对应
- 消息被逻辑删除后，不应影响计费记录

### 5.4 新增计费级用量表

建议新增独立表：`agent_response_usage`

这是未来订单计费的主依据，不建议只把计费字段塞进 `agent_message`。

推荐字段：

| 字段 | 说明 |
|------|------|
| `id` | 主键 |
| `conversation_id` | DocPilot 会话 ID |
| `request_message_id` | 本轮用户消息 ID |
| `assistant_message_id` | 本轮助手消息 ID |
| `owner_type` | 归属类型，例如 `ADMIN` |
| `owner_id` | 归属主体 ID |
| `scene` | 场景，例如 `ADMIN_DEBUG` |
| `agent_instance_id` | Agent 实例 ID |
| `agent_instance_name_snapshot` | 实例名称快照 |
| `model` | 调用模型 |
| `api_mode` | `RESPONSES` |
| `response_id` | Hermes response id |
| `previous_response_id` | 上一轮 response id |
| `response_status` | completed / failed / incomplete |
| `input_tokens` | 本次 response 输入 token |
| `output_tokens` | 本次 response 输出 token |
| `total_tokens` | 本次 response 总 token |
| `cache_read_tokens` | 本次 response 缓存读取 token |
| `cache_write_tokens` | 本次 response 缓存写入 token |
| `reasoning_tokens` | 本次 response 推理 token |
| `conversation_input_tokens` | 截至本次 response 的会话累计输入 token |
| `conversation_output_tokens` | 截至本次 response 的会话累计输出 token |
| `conversation_total_tokens` | 截至本次 response 的会话累计总 token |
| `conversation_cache_read_tokens` | 截至本次 response 的会话累计缓存读取 token |
| `conversation_cache_write_tokens` | 截至本次 response 的会话累计缓存写入 token |
| `conversation_reasoning_tokens` | 截至本次 response 的会话累计推理 token |
| `live_session_id` | dashboard 解析到的 live session |
| `logical_root_session_id` | 逻辑会话根 session |
| `logical_tip_session_id` | 逻辑会话 tip session |
| `compression_count` | dashboard 返回的压缩次数 |
| `context_length` | 上下文窗口长度 |
| `context_usage_percent` | 上下文占用比例 |
| `usage_source` | DASHBOARD / DASHBOARD_DERIVED / STREAM_DIAGNOSTIC / MANUAL_RECONCILE |
| `usage_status` | COMPLETE / PARTIAL / FAILED |
| `raw_stream_response_usage_json` | `/v1/responses` 返回的 `response.usage` 原始 JSON，仅作诊断 |
| `billing_usage_json` | 从 dashboard report 归一化后的计费用量 JSON |
| `dashboard_report_json` | dashboard report 原始 JSON |
| `billing_status` | PENDING / BILLED / IGNORED |
| `billed_at` | 计费完成时间 |
| `create_time` / `update_time` | 审计时间 |

推荐约束与索引：

- `uk_agent_response_usage_response_id`：`response_id` 唯一，防止重复计费
- `uk_agent_response_usage_assistant_message`：`assistant_message_id` 唯一
- `idx_agent_response_usage_conversation_order`：`conversation_id, create_time`
- `idx_agent_response_usage_owner_scene_time`：`owner_type, owner_id, scene, create_time`
- `idx_agent_response_usage_billing_status`：`billing_status, create_time`
- `idx_agent_response_usage_agent_instance_time`：`agent_instance_id, create_time`

计费表建议不做物理级联删除。即使聊天消息被隐藏或逻辑删除，用量记录仍应保留。

## 6. 用量口径

### 6.1 单次计费用量

计费用量来源优先级：

1. dashboard `by-response/{response_id}` 返回的模型调用 usage
2. dashboard report 中可被明确归因到本次 response 的 snapshot usage
3. dashboard session 累计值与上一条已入库计费用量做差
4. 人工或补偿任务复核后的 `MANUAL_RECONCILE`

字段映射：

- dashboard 单次模型调用输入 token -> `input_tokens`
- dashboard 单次模型调用输出 token -> `output_tokens`
- dashboard 单次模型调用总 token -> `total_tokens`
- dashboard / provider 返回的 cache hit 字段 -> `cache_read_tokens`
- dashboard / provider 返回的 cache creation 字段 -> `cache_write_tokens`
- dashboard / provider 返回的 reasoning 字段 -> `reasoning_tokens`

Responses 流里的 `response.usage` 处理规则：

- 仍然保存到 `raw_stream_response_usage_json`
- 可以同步展示为“Responses 原始 usage”
- 不写入计费字段，除非 `usage_source = STREAM_DIAGNOSTIC` 且 `usage_status = PARTIAL`
- 不允许直接进入订单扣费

如果 dashboard 没有直接给出缓存读写字段：

- 可用 dashboard `session.live.cache_read_tokens` / `cache_write_tokens` 与上一条已记录的累计值求差
- 如果无法可靠求差，字段写 `0`，`usage_status` 标为 `PARTIAL`
- `PARTIAL` 记录不应自动进入最终扣费，应等待补偿任务或人工复核

### 6.2 截至本次 response 的会话累计

计费级累计建议以 DocPilot 自己的逐条 usage 记录累加为准：

- `conversation_input_tokens = previous.conversation_input_tokens + input_tokens`
- `conversation_output_tokens = previous.conversation_output_tokens + output_tokens`
- `conversation_total_tokens = previous.conversation_total_tokens + total_tokens`
- `conversation_cache_read_tokens = previous.conversation_cache_read_tokens + cache_read_tokens`
- `conversation_cache_write_tokens = previous.conversation_cache_write_tokens + cache_write_tokens`
- `conversation_reasoning_tokens = previous.conversation_reasoning_tokens + reasoning_tokens`

dashboard `session.live` / `session.logical` 仍然需要保存，因为它能反映 Hermes 内部 session 与压缩链路，但不要直接作为唯一计费总账。

原因：

- `/v1/responses` 原始 `response.usage` 不包含缓存读取、缓存写入等订单计费需要的细项
- `/v1/responses` 原始 `response.usage` 更偏 Agent response/session 口径，不等同于底层大模型调用账单
- dashboard `session.live` / `session.logical` 是累计状态
- dashboard 的 `context` / `snapshot` 可能是 resolved live session 的最新状态，不一定是 response 生成当刻的历史快照
- 订单计费需要稳定历史值，因此应以本系统落库时形成的 usage 记录为准

### 6.3 并发约束

同一 `agent_conversation` 同一时间只允许一个流式请求执行。

后端应在会话维度加锁或使用数据库状态字段，避免两个 response 并行写入导致：

- `previous_response_id` 链断裂
- 累计 token 计算错序
- 重复计费

## 7. 后端改造方案

### 7.1 `infra.agent` 新增 Responses 客户端能力

建议新增或扩展：

- `HermesResponseStreamRequest`
- `HermesResponsesClient`
- `HermesResponsesStreamCapture`
- `HermesDashboardClient`
- `HermesContextUsageReport`
- `HermesTokenUsage`

职责：

- `/v1/responses` 请求体构造
- `previous_response_id` / `conversation_history` 续接策略
- Responses SSE 解析
- `response_id`、文本增量、工具事件、Responses 原始 usage 捕获
- dashboard `context-usage` 查询
- dashboard report 标准化

### 7.2 请求构造

首轮：

```json
{
  "model": "xxx",
  "input": "用户输入",
  "stream": true
}
```

后续：

```json
{
  "model": "xxx",
  "input": "用户输入",
  "previous_response_id": "resp_xxx",
  "stream": true
}
```

如果历史会话没有 `latest_response_id`，但本地已有消息，可临时使用：

```json
{
  "model": "xxx",
  "input": "用户输入",
  "conversation_history": [
    { "role": "user", "content": "..." },
    { "role": "assistant", "content": "..." }
  ],
  "stream": true
}
```

拿到新的 `response_id` 后，后续回到 `previous_response_id` 主路径。

### 7.3 流式事件转发

后端可以继续把上游 SSE 原样转发给前端，但 capture 必须识别 Responses 事件：

- `response.created`
- `response.output_text.delta`
- `response.output_item.added`
- `response.output_item.done`
- `response.completed`
- `response.failed`
- `response.incomplete`

建议额外发出 admin 自有事件，降低前端对 Hermes 原始协议的耦合：

- `agent.response.id`
- `agent.usage.delta`
- `agent.context.usage`
- `agent.error`

### 7.4 持久化顺序

推荐流程：

1. 校验当前管理员、会话归属、Agent 实例启用状态
2. 读取会话 `latest_response_id`
3. 写入用户消息
4. 调用 Hermes `/v1/responses`
5. 流式捕获文本、工具调用、`response_id`、Responses 原始 usage
6. 写入助手消息，包含 `response_id` 与原始 usage 诊断信息
7. 如果配置了 `dashboard_base_url` 且拿到 `response_id`，调用 dashboard `by-response`
8. 标准化 dashboard report 并提取计费级 usage
9. 写入或更新 `agent_response_usage`
10. 回填助手消息 usage 展示字段
11. 更新 `agent_conversation.latest_response_id` 与会话累计字段
12. 将 dashboard 上下文详情返回前端或允许前端刷新查询

### 7.5 Dashboard 查询接口

admin API 不使用路径参数，建议新增：

- `POST /api/admin/agent/response/context-usage`

请求体：

```json
{
  "conversationId": 1,
  "messageId": 2,
  "responseId": "resp_xxx"
}
```

后端校验：

- 当前管理员拥有该会话
- `messageId` 属于该会话
- `responseId` 与消息记录一致，或管理员有权限进行补偿查询
- 使用消息所属 Agent 实例的 dashboard 配置发起请求

## 8. 前端改造方案

### 8.1 Agent 管理页

表单新增：

- Dashboard API 地址
- Dashboard Key

列表和详情新增：

- dashboard 地址展示
- dashboard 最近检测状态
- 是否已配置 dashboard

说明：

- API Key 不回显明文，只展示脱敏值
- 编辑时 key 为空表示不修改
- 前端仍使用 Orval 生成接口，不手写重复 API 文件

### 8.2 Agent 调试页

需要复刻 demo 的 Responses 能力：

- `ChatMessage` 增加 `responseId`
- `ChatMessage` 增加 `usage`
- `ChatMessage` 增加 `contextUsage`
- 会话摘要增加 `latestResponseId`
- 解析 `response.created` 获取 `responseId`
- 解析 `response.completed` 获取 Responses 原始 `usage`，仅用于诊断展示
- 有 `responseId` 后自动请求后端 context usage 接口
- 消息卡片优先展示 dashboard 归因后的本次 token
- 右侧或弹窗展示 dashboard 返回的上下文与会话累计

如果仍保留协议切换：

- `RESPONSES` 作为默认模式
- 从 `RESPONSES` 切回 `CHAT_COMPLETIONS` 后，应清空该会话 `latest_response_id`
- 再切回 `RESPONSES` 时，若没有 `latest_response_id`，用 `conversation_history` 做一次过渡

如果本次不保留协议切换：

- admin Agent 调试统一使用 `RESPONSES`
- 旧的 chat-completions 解析只作为兼容代码保留一段时间

## 9. Flyway 迁移建议

下一版迁移建议命名：

- `V20__add_agent_responses_dashboard_usage.sql`

迁移内容：

1. `agent_instance` 增加 dashboard 字段
2. `agent_conversation` 增加 `api_mode`、`latest_response_id`、session 与累计 token 字段
3. `agent_message` 增加 response 与 usage 展示字段
4. 新建 `agent_response_usage`
5. 为 response、会话、计费状态增加索引

历史数据处理：

- 既有 `agent_conversation.api_mode` 可回填为 `CHAT_COMPLETIONS`
- 既有消息没有 `response_id` 和 usage，保持为空
- 既有消息不生成 `agent_response_usage`

## 10. 验证清单

后端：

- `mvn compile`
- `/api/admin/agent/chat/stream` 或新流式接口可以返回 Responses SSE
- 首轮无 `previous_response_id` 可成功创建 response
- 第二轮使用上一轮 `response_id` 续接
- `agent_message.response_id` 成功落库
- `agent_response_usage` 每个 response 只写一条
- dashboard 不可用时消息仍落库，usage 标记 `PARTIAL` 或 `FAILED`
- dashboard 可用时能保存 `dashboard_report_json`

前端：

- 用户发送消息后能看到流式文本
- 工具调用仍能按原卡片展示
- 助手消息展示 response id 与单次 token
- 上下文详情弹窗展示本次用量、会话累计、缓存读写、上下文压力
- 刷新会话详情后 response id 和 usage 不丢失

数据：

- 同一 response id 重放不会重复计费
- 同一会话累计 token 单调递增
- 消息逻辑删除不删除 `agent_response_usage`
- 缓存读写缺失时可识别为 `PARTIAL`

## 11. 实施顺序

建议拆成四个独立提交：

1. 后端数据模型与 Flyway：新增字段和 `agent_response_usage`
2. 后端协议能力：实现 `/v1/responses`、dashboard client、usage 持久化
3. admin API 与前端生成：新增 DTO/VO 后等待用户运行 `npm run generate:api`
4. admin 前端页面：Agent 管理表单、Agent 调试页 response id / usage / context 展示

注意：

- 新增后台接口后，不要由 agent 自行运行 `npm run generate:api`
- 权限同步也需要开发人员手动运行同步脚本
- 真实订单扣费在 usage 表稳定后再接入
