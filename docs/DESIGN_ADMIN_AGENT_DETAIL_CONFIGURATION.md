# Admin Agent 详细配置页设计方案

创建日期：2026-05-07
最后更新：2026-05-07
影响范围：`spring-backend/`、`admin-frontend/`、`docs/`

## 1. 背景

当前后台已经具备 Agent 管理、Agent 调试台、Responses 用量记录与 Dashboard 上下文查询方案。随着 Hermes Dashboard API 能力被整理为正式手册，后台需要从“登记 Agent 实例 + 调试对话”进一步升级为“按实例查看和管理 Hermes 运行状态”的详细配置页。

本方案依赖文档：

- [API_HERMES_DASHBOARD.md](./API_HERMES_DASHBOARD.md)
- [DESIGN_ADMIN_AGENT_MANAGEMENT.md](./DESIGN_ADMIN_AGENT_MANAGEMENT.md)
- [DESIGN_ADMIN_AGENT_RESPONSES_DASHBOARD_USAGE.md](./DESIGN_ADMIN_AGENT_RESPONSES_DASHBOARD_USAGE.md)

核心原则：

- 前端不能直接访问 Hermes Dashboard。
- Dashboard URL 与 token 只能保存在后端，并由 Java 后端统一转发访问。
- Agent 详细配置页不进入后台左侧菜单，只能从 Agent 实例列表的操作按钮进入。
- 由于当前 Hermes 已经被魔改，后台只提供 gateway 重启能力，不提供 Hermes update 能力。

## 2. 目标与边界

### 2.1 本次目标

新增后台 Agent 详细配置页，围绕单个 Agent 实例提供：

- 状态页：展示 Agent 实例状态、Dashboard 状态、gateway 状态，并提供重启按钮
- 日志页：读取 Hermes Dashboard `/api/logs`
- LLM 配置页：管理模型连接配置、上下文长度、系统提示词、模型积分费率
- Skill 管理页：展示 Hermes skills，并仅支持启用/禁用开关
- 调试台增强：左侧增加临时 system prompt 输入，并新增积分消耗统计，用于同时测试提示词效果和模型费率口径
- 后端代理：所有 Dashboard API 均由 Spring Boot admin 接口转发，不暴露 dashboard token

### 2.2 本次不做

- 不新增左侧菜单项
- 不把页面开放给 `web-frontend`
- 不直接从前端调用 Dashboard URL
- 不实现 `/api/hermes/update`
- 不实现 Skill 创建、编辑、删除、内容查看
- 不实现 Dashboard raw YAML 的任意编辑器
- 不实现真实订单扣费，只补齐计费所需的模型费率字段
- 不做多 Agent 批量 Dashboard 配置下发

## 3. 页面入口与路由

### 3.1 入口

在 Agent 管理页实例列表中新增操作按钮：

- 按钮文案：`详细配置`
- 图标建议：`Settings` 或 `SlidersHorizontal`
- 入口位置：列表行操作、卡片快捷操作都可以提供

点击后跳转到当前实例的详细配置页。

### 3.2 路由

前端仍需要注册受保护路由，但该路由不进入菜单树。

建议路径：

- `/agent/instances/detail`

查询参数：

- `id`

示例：

```text
/agent/instances/detail?id=123
```

说明：

- 项目后端接口禁止路径参数，前端页面路由可以使用 query 参数保持风格一致。
- 路由在 `admin-frontend/src/routes.tsx` 注册为隐藏页面。
- 开发者模式菜单不展示该页面。
- 普通角色不能通过菜单分配该页面，只能在拥有 Agent 管理页和相关接口权限时从列表进入。

## 4. 页面信息架构

为了避免与后台主布局左侧菜单形成视觉冲突，详细配置页内部不再使用左侧二级菜单。页面采用“顶部分类卡片 + 下方内容区”的结构。

### 4.1 顶部分类卡片

顶部横向分类卡片：

- `状态`
  - Agent 实例状态、Dashboard 状态、gateway 状态、重启按钮
- `日志`
  - agent / gateway / errors 日志读取与过滤
- `LLM 配置`
  - 模型配置、Dashboard config 相关字段、API key 状态、系统提示词、积分费率
- `Skills`
  - skill 列表与启用开关

交互要求：

- 卡片作为页面内 tab 使用
- 当前选中卡片高亮
- 移动端允许横向滚动
- 不把这些分类做成后台菜单或侧边栏

### 4.2 顶部实例摘要

分类卡片上方建议保留一行实例摘要：

- Agent 名称
- Agent 编码
- Hermes API 地址
- Dashboard 地址
- 启用状态
- 最近健康状态
- 返回 Agent 管理页按钮

敏感信息展示：

- API key 只展示脱敏值
- Dashboard token 只展示脱敏值
- 不提供“复制完整 key”能力

## 5. 数据模型扩展

本次扩展现有 `agent_instance` 表。字段命名以最终实现为准，以下为建议设计。

### 5.1 模型连接配置字段

在 `agent_instance` 上新增或规范化以下字段：

| 字段 | 类型建议 | 说明 |
| --- | --- | --- |
| `model_name` | `varchar(255)` | 默认真实模型名，替代或同步旧 `default_model` |
| `model_provider` | `varchar(100)` | provider slug，例如 `openrouter`、`anthropic`、`custom`、`minimax-cn` |
| `model_base_url` | `varchar(500)` | 模型 provider base URL，可为空 |
| `model_api_mode` | `varchar(80)` | Hermes provider API mode 覆盖，例如 `responses`、`anthropic_messages` |
| `model_context_length` | `bigint` | 上下文窗口覆盖；为空或 0 表示自动探测 |
| `model_config_json` | `json` / `text` | 预留扩展字段，保存无法结构化入列的 provider 参数 |

兼容策略：

- 如果当前表已有 `default_model`，短期保留并与 `model_name` 同步。
- 新代码优先读取 `model_name`。
- 历史数据迁移时可将 `default_model` 回填到 `model_name`。

### 5.2 模型积分费率字段

在 `agent_instance` 上新增模型费率字段，用于未来积分扣费。建议明确单位为“每 1000 tokens 消耗积分”，避免后续口径歧义。

| 字段 | 类型建议 | 说明 |
| --- | --- | --- |
| `input_credit_per_1k_tokens` | `decimal(18,6)` | 输入 token 费率 |
| `output_credit_per_1k_tokens` | `decimal(18,6)` | 输出 token 费率 |
| `cache_read_credit_per_1k_tokens` | `decimal(18,6)` | 缓存读取 token 费率 |
| `cache_write_credit_per_1k_tokens` | `decimal(18,6)` | 缓存写入 token 费率 |

计费约定：

- 本次只保存费率，不实际扣费。
- 未来扣费以 `agent_response_usage` 的逐条 response 用量为依据。
- 若某类 token 未返回或无法可靠归因，对应 token 数按 0 参与计算，并将 usage 标记为 `PARTIAL`。
- 积分计算公式建议：

```text
credits =
  input_tokens / 1000 * input_credit_per_1k_tokens
  + output_tokens / 1000 * output_credit_per_1k_tokens
  + cache_read_tokens / 1000 * cache_read_credit_per_1k_tokens
  + cache_write_tokens / 1000 * cache_write_credit_per_1k_tokens
```

### 5.3 系统提示词字段

在 `agent_instance` 上新增：

| 字段 | 类型建议 | 说明 |
| --- | --- | --- |
| `system_prompt` | `text` | 当前 Agent 实例的默认系统提示词 |

语义：

- 这是 DocPilot 侧为该 Agent 实例维护的默认系统提示词。
- 调试台发送 `/v1/responses` 请求时，后端应把它注入本次 Hermes 请求。
- 如果管理员在调试台输入临时 system prompt，则临时值优先，不覆盖数据库字段。
- 如果临时值为空，则使用 `agent_instance.system_prompt`。

注入策略：

- 首选：使用 `/v1/responses` 请求体的 `instructions` 字段注入。
- 兼容：如果目标 Hermes 版本只支持历史消息方式，可在首轮请求的 `conversation_history` 或等效字段中注入 system 角色消息。
- 不建议把系统提示词拼接到用户消息正文中。

### 5.4 Dashboard 配置字段

沿用 Responses 用量方案中的 Dashboard 字段：

| 字段 | 类型建议 | 说明 |
| --- | --- | --- |
| `dashboard_base_url` | `varchar(500)` | Hermes Dashboard 地址 |
| `dashboard_api_key_cipher` | `text` | Dashboard token/API key 加密值 |
| `dashboard_api_key_mask` | `varchar(100)` | 脱敏展示值 |
| `last_dashboard_checked_at` | `datetime` | 最近 Dashboard 检测时间 |
| `last_dashboard_latency_ms` | `bigint` | 最近 Dashboard 检测延迟 |
| `last_dashboard_message` | `varchar(500)` | 最近 Dashboard 检测说明 |

安全要求：

- Dashboard token 必须加密存储。
- 前端永不接收明文 token。
- 后端日志不得打印 token。

## 6. 后端代理设计

### 6.1 总体原则

所有 Hermes Dashboard API 访问统一走 Java 后端转发：

```text
admin-frontend
  -> /api/admin/agent/instance/dashboard/*
  -> spring-backend 解密 dashboard token
  -> Hermes Dashboard /api/*
```

禁止：

- 前端直接请求 `dashboard_base_url`
- 前端提交 dashboard token 给转发接口
- 后端把 dashboard token、`.env` 明文、完整 API key 返回给前端

### 6.2 后端模块建议

新增或扩展：

- `com.docpilot.infra.agent.dashboard.HermesDashboardClient`
  - 负责请求 Dashboard API
  - 注入 `Authorization: Bearer <dashboard_api_key>`
  - 标准化 base URL
  - 处理超时、错误体、日志脱敏
- `com.docpilot.admin.service.agent.AgentDashboardService`
  - 校验 Agent 实例权限
  - 解密 Dashboard token
  - 调用 `HermesDashboardClient`
  - 对返回数据做脱敏与 DTO 转换
- `com.docpilot.admin.controller.agent.AgentDashboardController`
  - 暴露 admin API
  - 仅使用 GET / POST
  - 不使用路径参数

### 6.3 代理接口设计

接口前缀建议：

```text
/api/admin/agent/instance/dashboard
```

#### Dashboard 状态

```text
GET /api/admin/agent/instance/dashboard/status
```

参数：

- `agentInstanceId`

后端访问：

- `GET /api/status`

返回：

- Dashboard version
- `hermes_home`
- `config_path`
- `gateway_running`
- `gateway_state`
- `gateway_health_url`
- `active_sessions`
- 最近检测延迟

operationId：

- `getAgentDashboardStatus`

#### Gateway 重启

```text
POST /api/admin/agent/instance/dashboard/gateway-restart
```

Body：

```json
{
  "agentInstanceId": 123
}
```

后端访问：

- `POST /api/gateway/restart`

operationId：

- `restartAgentDashboardGateway`

注意：

- 不实现 `POST /api/hermes/update`。
- 前端不展示更新按钮。

#### 后台动作状态

```text
GET /api/admin/agent/instance/dashboard/action-status
```

参数：

- `agentInstanceId`
- `name`，一期只允许 `gateway-restart`
- `lines`

后端访问：

- `GET /api/actions/gateway-restart/status?lines=200`

operationId：

- `getAgentDashboardActionStatus`

#### 日志读取

```text
GET /api/admin/agent/instance/dashboard/logs
```

参数：

- `agentInstanceId`
- `file`：`agent` / `gateway` / `errors`
- `lines`
- `level`
- `component`
- `search`

后端访问：

- `GET /api/logs`

operationId：

- `getAgentDashboardLogs`

#### LLM 配置读取

```text
GET /api/admin/agent/instance/dashboard/llm-config
```

参数：

- `agentInstanceId`

后端访问：

- `GET /api/config`
- `GET /api/config/schema`
- `GET /api/model/info`
- `GET /api/env`

返回建议：

- DocPilot `agent_instance` 中的模型配置与费率
- Dashboard 当前模型配置摘要
- Dashboard model info
- LLM provider env 的脱敏状态

operationId：

- `getAgentDashboardLlmConfig`

#### LLM 配置保存

```text
POST /api/admin/agent/instance/dashboard/llm-config/update
```

Body 建议：

```json
{
  "agentInstanceId": 123,
  "modelName": "MiniMax-M2.7-highspeed",
  "modelProvider": "minimax-cn",
  "modelBaseUrl": "https://api.minimaxi.com/anthropic",
  "modelApiMode": "anthropic_messages",
  "modelContextLength": 204800,
  "systemPrompt": "始终用中文回答。",
  "inputCreditPer1kTokens": 0.01,
  "outputCreditPer1kTokens": 0.05,
  "cacheReadCreditPer1kTokens": 0.001,
  "cacheWriteCreditPer1kTokens": 0.002,
  "applyToDashboard": true
}
```

行为：

1. 保存 DocPilot `agent_instance` 模型配置、系统提示词和费率字段。
2. 当 `applyToDashboard = true` 时，后端读取 Dashboard `/api/config`，只修改受控字段后通过 `PUT /api/config` 保存。
3. 如果修改了 `.env` 相关 provider key，应通过单独的 env 接口完成，并提示 gateway 可能需要重启。

operationId：

- `updateAgentDashboardLlmConfig`

受控 Dashboard 字段建议：

- `model`
- `model_context_length`
- `model.provider`
- `model.base_url`
- `model.api_mode`
- `agent.system_prompt`

说明：

- 不开放 raw YAML 任意编辑。
- 不在前端暴露完整 `.env` 值。

#### Provider 环境变量保存

```text
POST /api/admin/agent/instance/dashboard/env/update
```

Body：

```json
{
  "agentInstanceId": 123,
  "key": "MINIMAX_CN_API_KEY",
  "value": "..."
}
```

后端访问：

- `PUT /api/env`

operationId：

- `updateAgentDashboardEnv`

限制：

- 只允许写入 Dashboard `/api/env` 返回 catalog 中存在的 key。
- 前端不提供 reveal 功能；一期不调用 `/api/env/reveal`。
- 保存后提示 gateway 可能需要重启。

#### Skill 列表

```text
GET /api/admin/agent/instance/dashboard/skills
```

参数：

- `agentInstanceId`

后端访问：

- `GET /api/skills`

operationId：

- `listAgentDashboardSkills`

#### Skill 开关

```text
POST /api/admin/agent/instance/dashboard/skill/toggle
```

Body：

```json
{
  "agentInstanceId": 123,
  "name": "skill-name",
  "enabled": true
}
```

后端访问：

- `PUT /api/skills/toggle`

operationId：

- `toggleAgentDashboardSkill`

限制：

- 只做开关。
- 不展示 Skill 文件内容。
- 不做 Skill 创建、编辑、删除。
- 提示“新会话或重启后更稳定生效”。

## 7. 详细配置页功能设计

### 7.1 状态卡片

状态页展示：

- DocPilot 实例状态
  - 启用/停用
  - 最近 Hermes API 健康检测
  - 最近 Dashboard 检测
- Dashboard 状态
  - version
  - `hermes_home`
  - `config_path`
  - `active_sessions`
- Gateway 状态
  - `gateway_running`
  - `gateway_state`
  - `gateway_health_url`
  - `gateway_exit_reason`
  - `gateway_updated_at`

操作：

- 刷新状态
- 重启 gateway
- 查看重启动作日志

禁止：

- 不展示“更新 Hermes”按钮。
- 不调用 `/api/hermes/update`。

### 7.2 日志页

日志页调用后端代理日志接口，支持：

- 日志文件：`agent`、`gateway`、`errors`
- 行数：100 / 200 / 500
- 日志等级：ALL / DEBUG / INFO / WARNING / ERROR
- 组件：gateway / agent / tools / cli / cron
- 搜索关键词
- 手动刷新

前端展示：

- 使用等宽字体日志区域
- 保留换行
- 不自动高亮敏感 token
- 后端应先做敏感信息脱敏

### 7.3 LLM 配置页

LLM 配置页分为四块：

1. 模型连接配置
   - 模型名
   - provider
   - base URL
   - API mode
   - context length
2. Provider key 状态
   - 只展示是否已配置和脱敏值
   - 允许重新写入 key
   - 不提供 reveal
3. 系统提示词
   - 编辑 `agent_instance.system_prompt`
   - 可选择是否同步到 Dashboard `agent.system_prompt`
4. 积分费率
   - 输入 token 费率
   - 输出 token 费率
   - 缓存读取 token 费率
   - 缓存写入 token 费率

保存策略：

- 默认保存到 DocPilot 数据库。
- 勾选“同步到 Hermes Dashboard 配置”时，再通过后端代理写 Dashboard `/api/config`。
- 如果修改 key，单独调用 env 保存接口。
- 保存后提示是否需要重启 gateway，但不自动重启。

### 7.4 Skill 管理页

Skill 管理页只做：

- skill 列表
- 名称
- 描述
- 来源目录
- 启用状态
- 开关

不做：

- 内容预览
- 编辑 `SKILL.md`
- 新增 skill
- 删除 skill
- 外部目录管理

生效提示：

- Dashboard 的 skill toggle 本质上修改 `config.yaml.skills.disabled`。
- 运行中的 agent 可能不会立即更新 prompt。
- 新会话、新 agent 或 gateway 重启后更稳定。

## 8. Agent 调试台增强

本次 Agent 调试台需要同步更新两类能力：

- 临时 system prompt：用于测试实例默认系统提示词或临时覆盖提示词。
- 积分消耗统计：用于按当前 Agent 实例费率展示本轮与会话累计积分消耗。

### 8.1 左侧临时 System Prompt

Agent 调试台左侧配置区新增折叠项：

- 标题：`临时 System Prompt`
- 控件：多行文本框
- 默认值：空
- 辅助操作：
  - 使用实例默认提示词
  - 清空

语义：

- 仅用于当前调试会话或当前发送请求。
- 不自动保存到 Agent 实例。
- 不写入浏览器长期存储，避免误用临时敏感提示词。
- 当文本框为空时，后端使用 `agent_instance.system_prompt`。
- 当文本框有值时，后端优先使用临时值。

### 8.2 流式请求入参

调试台流式接口新增字段：

```json
{
  "conversationId": 1,
  "agentInstanceId": 123,
  "message": "你好",
  "model": "MiniMax-M2.7-highspeed",
  "temporarySystemPrompt": "你是一个严谨的测试助手。"
}
```

后端行为：

1. 校验会话归属当前管理员。
2. 读取 Agent 实例默认 `system_prompt`。
3. 如果 `temporarySystemPrompt` 非空，使用临时值覆盖默认值。
4. 调用 `/v1/responses` 时注入 system prompt。
5. 只把用户消息和助手响应作为普通聊天记录保存。
6. 不把临时 system prompt 写入 `agent_message.content`。

审计建议：

- 可在助手消息扩展字段中保存 `system_prompt_source`：`INSTANCE_DEFAULT` / `TEMPORARY` / `NONE`。
- 不保存临时 system prompt 明文，除非后续明确需要审计该内容。

### 8.3 积分消耗统计

Agent 调试台需要在消息与会话层面展示积分消耗统计，和临时 system prompt 一起作为本次调试台改造项。

展示位置建议：

- 助手消息卡片底部：展示本轮 token 与本轮积分消耗。
- 上下文/用量详情弹窗：展示输入、输出、缓存读取、缓存写入四类 token 和对应积分。
- 会话顶部或右侧摘要：展示当前会话累计 token 与累计积分。

统计口径：

- token 来源优先使用 `agent_response_usage` 中 Dashboard 归因后的逐条 response 用量。
- 费率来源使用当前请求所属 `agent_instance` 的四类费率字段。
- 本轮积分按本次 response 的输入、输出、缓存读取、缓存写入 token 分项计算。
- 会话累计积分按该会话所有 `agent_response_usage` 记录累加，不能只依赖前端临时状态。
- 当 usage 为 `PARTIAL` 或 Dashboard 不可用时，前端应明确展示“统计不完整”，不应显示为最终扣费结果。

本次语义：

- 这是调试统计与费率校验能力。
- 不执行真实用户扣费。
- 不修改订单、钱包、积分流水。
- 若费率为空或 0，对应分项积分显示为 0。

后端返回建议：

```json
{
  "turnCreditUsage": {
    "inputCredits": 0.12,
    "outputCredits": 0.08,
    "cacheReadCredits": 0.01,
    "cacheWriteCredits": 0.00,
    "totalCredits": 0.21
  },
  "conversationCreditUsage": {
    "totalCredits": 1.35
  },
  "creditUsageStatus": "COMPLETE"
}
```

## 9. 权限与安全

### 9.1 权限边界

新增接口仍属于 admin 边界：

- `/api/admin/agent/instance/dashboard/**`

要求：

- Controller 必须在 `com.docpilot.admin` 下。
- 方法必须有稳定 `operationId`。
- 只使用 GET / POST。
- 不使用 `@PathVariable`。

### 9.2 Dashboard token 安全

- token 加密存储。
- token 解密只发生在后端调用 Dashboard 前。
- token 不进入前端响应。
- 日志中不打印 token。
- 异常信息中不包含完整 Dashboard URL 查询串和鉴权头。

### 9.3 转发白名单

后端代理不做“任意路径转发”，只允许本方案定义的 Dashboard API：

- `/api/status`
- `/api/gateway/restart`
- `/api/actions/gateway-restart/status`
- `/api/logs`
- `/api/config`
- `/api/config/schema`
- `/api/model/info`
- `/api/env`
- `/api/skills`
- `/api/skills/toggle`

明确禁止：

- `/api/hermes/update`
- `/api/env/reveal`
- `/api/config/raw`
- `/api/pty`
- `/api/ws`
- `/api/pub`
- `/api/events`
- 未登记的 `/api/plugins/*`

上下文用量插件接口仍按 Responses 用量方案单独实现：

- Dashboard 原始路径：`/api/plugins/context-usage/by-response/{response_id}`
- Admin 后端代理路径：`POST /api/admin/agent/response/context-usage`

### 9.4 操作审计

以下 Service 方法应标注 `@OperationLog`：

- 更新 Agent LLM 配置
- 更新模型费率
- 更新系统提示词
- 刷新或补偿计算调试台积分消耗统计
- 写入 Dashboard env
- 切换 skill
- 重启 gateway

只读接口不强制记录操作日志，但应保留普通 API 访问日志。

## 10. Flyway 迁移建议

下一版迁移建议命名：

```text
V{next}__extend_agent_instance_detail_config.sql
```

迁移内容：

1. `agent_instance` 增加模型配置字段
2. `agent_instance` 增加四类积分费率字段
3. `agent_instance` 增加 `system_prompt`
4. 如果尚未落地，补齐 dashboard URL/token 字段
5. 从旧 `default_model` 回填 `model_name`
6. 增加必要索引

建议索引：

- `idx_agent_instance_model_provider(model_provider)`
- `idx_agent_instance_dashboard_checked(last_dashboard_checked_at)`

历史兼容：

- 历史实例 `system_prompt` 为空。
- 历史实例费率默认为 `0`，表示不扣费。
- 历史实例如果只有 `default_model`，迁移到 `model_name`。

## 11. 前端实现建议

目录建议：

```text
admin-frontend/src/pages/system/AgentInstanceDetailPage.tsx
admin-frontend/src/pages/system/agent-instance-detail/
├── agent-instance-detail-types.ts
├── components/
│   ├── AgentDetailHeader.tsx
│   ├── AgentDetailTabs.tsx
│   ├── AgentStatusPanel.tsx
│   ├── AgentLogsPanel.tsx
│   ├── AgentLlmConfigPanel.tsx
│   └── AgentSkillsPanel.tsx
└── agent-instance-detail.css
```

组件原则：

- 页面是后台管理工具，不做营销式布局。
- 顶部分类卡片使用紧凑卡片或 segmented tab。
- 表单、日志、列表保持高密度、可扫描。
- 不嵌套卡片。
- 按钮使用图标和短文本。

API 调用：

- 非流式接口优先使用 Orval generated endpoint。
- 新增后端接口后等待开发人员手动执行 `npm run generate:api`。
- 在生成前如需临时联调，可用现有 custom axios，但最终应切回 generated 函数。

## 12. 后端实施顺序

建议拆分为以下独立提交：

1. 文档与 Dashboard API 手册归档
2. Flyway 扩展 `agent_instance`
3. 后端 DTO/VO 与实例详情接口
4. `HermesDashboardClient` 与 Dashboard 代理白名单
5. 状态、日志、LLM 配置、Skill 开关接口
6. 调试台流式接口增加临时 system prompt 与积分消耗统计返回
7. 等待用户运行 `npm run generate:api`
8. 前端 Agent 详细配置页
9. 前端 Agent 调试台左侧临时 system prompt 与积分消耗统计展示
10. 后端编译、前端构建、手动权限同步

## 13. 验证清单

后端：

- `mvn compile`
- Dashboard status 能返回并脱敏
- 日志接口能按 file/level/component/search 过滤
- LLM 配置保存只修改白名单字段
- env 更新不能写入 catalog 外 key
- skill 开关能反映 Dashboard `/api/skills` 状态变化
- gateway restart 能返回 action，并能查询 action status
- 不存在可调用 `/api/hermes/update` 的 admin 接口

前端：

- Agent 管理列表能跳转详细配置页
- 详细配置页不出现在左侧菜单
- 顶部分类卡片能切换状态/日志/LLM/Skills
- token/API key 不回显明文
- 调试台临时 system prompt 能影响下一次 `/v1/responses` 调试
- 清空临时 prompt 后回到实例默认 system prompt
- 调试台能展示本轮积分消耗和会话累计积分消耗
- Dashboard 用量不完整时，积分统计能明确标记为不完整而不是最终扣费

数据：

- 历史实例可正常打开详情页
- 未配置 Dashboard 的实例展示明确空状态
- 费率字段为空或 0 时不会触发扣费
- 保存系统提示词不会污染历史消息正文
- 积分消耗统计来自后端 `agent_response_usage` 与实例费率计算结果，不只依赖前端估算

## 14. 当前决策总结

- Agent 详细配置页是隐藏路由，只从 Agent 管理列表进入。
- 页面内部用顶部分类卡片区分状态、日志、LLM 配置和 Skills。
- Dashboard API 一律由 Java 后端代理，前端不直接访问 Dashboard。
- 后端代理使用白名单，不提供任意路径转发。
- 不实现 Hermes update，只实现 gateway restart。
- `agent_instance` 扩展模型配置、四类积分费率、系统提示词。
- Agent 调试台新增临时 system prompt，用于测试但不自动落库。
- Agent 调试台新增积分消耗统计，按 Dashboard 用量和实例费率展示本轮与会话累计消耗，但不执行真实扣费。
- Skill 管理一期仅做启用/禁用开关。
