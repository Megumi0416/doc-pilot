# Admin Agent 管理方案

创建日期：2026-04-28
最后更新：2026-04-28
影响范围：`spring-backend/`、`admin-frontend/`、`docs/`

## 1. 背景

当前后台已经落地“Agent 调试台”，管理员可以通过页面填写 Hermes Base URL、API Key、模型名称并进行流式对话调试。

随着 Hermes Agent 实例数量增加，继续让每次调试都手动输入连接信息会带来几个问题：

- 多个 Agent 分布在不同 IP、不同端口，人工维护容易填错
- API Key 需要长期保存，不能继续只放在浏览器或临时请求中
- 调试消息无法追溯到底使用了哪个 Agent 实例
- 管理员缺少整体集群视图，无法快速知道哪些 Agent 健康、哪些异常
- 后续 web 业务端也可能需要按实例、场景或策略选择 Agent

因此需要新增“Agent 管理”能力，将 Hermes Agent 实例纳入后台统一管理，并改造调试台从“手填连接”升级为“选择已登记 Agent 实例”。

## 2. 目标与边界

### 2.1 本次目标

新增后台 Agent 管理页面，支持管理员维护多个 Hermes Agent 实例，并让 Agent 调试台使用这些实例。

本次目标包括：

- 新增 Agent 实例持久化模型
- API Key 存入数据库，但必须加密保存
- 后台 Agent 管理页展示集群概况与实例列表
- 支持列表视图 / 卡片视图切换
- 支持新增、编辑、启用/停用、健康检测 Agent 实例
- Agent 调试台从手填 `baseUrl` / `apiKey` 改为选择 Agent 实例
- `agent_message` 记录本条消息使用的 Agent 实例
- 统计今日会话数、健康 Agent 数等管理指标

### 2.2 本次不做

- 不做复杂自动负载均衡策略
- 不做 Agent 实例自动发现
- 不做跨管理员独立 Agent 配置
- 不做多租户隔离
- 不把 API Key 明文返回给前端
- 不把 Agent 实例管理做进 `web-frontend`

### 2.3 与现有调试台关系

现有调试台是一期“临时连接配置”方案。Agent 管理落地后：

- 调试台侧栏中的 Hermes Base URL、API Key 输入框应移除或隐藏
- 调试台改为选择一个已启用 Agent 实例
- 模型列表从所选 Agent 实例拉取
- 流式对话接口只提交 `agentInstanceId`、`conversationId`、`message`、`model`
- 后端从数据库读取并解密 Agent 实例连接信息

## 3. 总体架构

继续沿用“共享 Agent 核心能力 + admin 边界管理入口”的架构。

### 3.1 后端分层

- `com.docpilot.domain.agent`
  - 放 Agent 实例、会话、消息等共享数据模型与 Mapper
  - 新增 `AgentInstance`
  - `AgentConversation`、`AgentMessage` 增加 Agent 实例关联字段
- `com.docpilot.infra.agent`
  - 放 Hermes Client、URL 校验、API Key 加密/解密、健康检测能力
  - 不依赖 admin/web 登录态
- `com.docpilot.admin`
  - 放 Agent 管理 Controller、Service、DTO、VO
  - 负责后台权限、操作审计、页面所需聚合数据
  - 负责调用 `infra.agent` 完成连接检测、模型拉取、流式代理
- `com.docpilot.common`
  - 继续只放通用协议和异常
  - 不放 Agent 业务模型

### 3.2 前端分层

- `admin-frontend/src/pages/system/AgentManagementPage.tsx`
  - Agent 管理页面容器
- `admin-frontend/src/pages/system/agent-management/*`
  - 管理页组件、内部类型、样式
- `admin-frontend/src/pages/system/AgentDebugPage.tsx`
  - 调试页继续保留聊天 UI
  - 连接设置区改为 Agent 实例选择

## 4. 页面设计

## 4.1 路由与菜单

新增后台页面路由：

- 路径建议：`/system/agents`
- 标题建议：`Agent管理`
- 图标建议：`Bot` 或 `Network`

说明：

- 页面加入 `admin-frontend/src/routes.tsx`
- 超级管理员开发者模式自动可见
- 普通角色需要在后台菜单管理中手动新增菜单项
- 新增后端接口权限后，需要开发人员手动运行权限同步脚本

## 4.2 页面信息架构

Agent 管理页采用三段式结构：

1. 顶部状态卡片
2. 中部筛选与操作区
3. 下方 Agent 实例列表 / 卡片视图

## 4.3 顶部状态卡片

建议展示以下卡片：

- `Agent总数`
  - 当前未删除 Agent 实例总数
- `健康Agent数`
  - 最近一次健康检测为 `ONLINE` 且启用的实例数
- `异常Agent数`
  - 最近一次健康检测为 `OFFLINE` / `ERROR` 的实例数
- `今日会话数`
  - 当天产生过消息的会话数，按 `agent_conversation` 或 `agent_message` 统计
- `今日消息数`
  - 当天用户消息 + 助手消息数量
- `平均延迟`
  - 最近一次健康检测延迟的平均值，单位 ms

一期至少实现：

- Agent总数
- 健康Agent数
- 异常Agent数
- 今日会话数

## 4.4 筛选与操作区

筛选项建议：

- 关键词：名称、编码、Base URL
- 状态：全部 / 在线 / 离线 / 未检测
- 启用状态：全部 / 已启用 / 已停用

操作项：

- 新增 Agent
- 刷新全部健康状态
- 列表 / 卡片视图切换

## 4.5 Agent 实例展示

### 列表视图

适合大量实例，字段建议：

- 名称
- 编码
- Base URL
- 默认模型
- 启用状态
- 健康状态
- 最近检测时间
- 延迟
- 今日会话数
- 操作：检测 / 编辑 / 启停

### 卡片视图

适合快速观察集群状态，卡片内容建议：

- Agent 名称与状态徽标
- Base URL
- 默认模型
- 最近健康检测信息
- 今日会话数 / 今日消息数
- 快捷操作：调试、检测、编辑

## 4.6 新增 / 编辑 Agent 弹窗

字段建议：

- Agent 名称：必填
- Agent 编码：必填，全局唯一，便于后续策略引用
- Base URL：必填，仅允许 `http` / `https`
- API Key：新增时必填，编辑时可留空表示不修改
- 默认模型：可选
- 描述：可选
- 启用状态：默认启用

安全显示策略：

- 列表与详情只展示 `api_key_mask`
- 编辑弹窗不回显完整 API Key
- 若需要修改 API Key，用户重新输入新值

## 5. 数据模型设计

## 5.1 Agent 实例表

新增表：`agent_instance`

建议字段：

- `id`
- `name`：实例名称
- `code`：实例编码，全局唯一
- `description`：描述
- `base_url`：Hermes API 基础地址
- `api_key_cipher`：加密后的 API Key
- `api_key_mask`：脱敏展示值，例如 `sk-***abcd`
- `default_model`：默认模型
- `enabled`：是否启用
- `health_status`：`UNKNOWN` / `ONLINE` / `OFFLINE`
- `last_health_checked_at`：最近健康检测时间
- `last_health_latency_ms`：最近健康检测延迟
- `last_health_message`：最近检测说明或错误信息
- `last_models_json`：最近一次拉取的模型列表 JSON，可选
- `sort_order`：排序值
- `is_deleted`
- `create_time`
- `update_time`

建议索引：

- `uk_agent_instance_code(code) where is_deleted = 0`
- `idx_agent_instance_enabled_health(enabled, health_status)`
- `idx_agent_instance_update_time(update_time)`

说明：

- `base_url` 不建议加密，便于运维定位
- `api_key_cipher` 必须加密保存
- `api_key_mask` 只用于展示，不能用于请求
- 停用实例不能被调试台选择，也不能用于新请求

## 5.2 Agent 健康检测日志表

新增表：`agent_instance_health_log`

建议字段：

- `id`
- `agent_instance_id`
- `status`：`ONLINE` / `OFFLINE`
- `latency_ms`
- `message`
- `checked_by`：触发检测的管理员 ID，可为空表示系统任务
- `checked_at`
- `is_deleted`
- `create_time`
- `update_time`

说明：

- 实例表保存最近一次健康状态
- 日志表保存历史检测记录，便于后续趋势图和问题追踪
- 一期如果希望降低复杂度，可以先只做实例表快照，健康日志表作为二期；但推荐本次一起建表

## 5.3 会话表调整

现有表：`agent_conversation`

新增字段：

- `agent_instance_id`：会话最近使用或默认使用的 Agent 实例 ID

语义：

- 新建会话时写入当前选择的 Agent 实例
- 如果同一会话后续切换 Agent，则更新为最近一次使用的实例
- 会话列表可按该字段展示“最近使用 Agent”

建议索引：

- `idx_agent_conv_agent_instance(agent_instance_id)`

## 5.4 消息表调整

现有表：`agent_message`

新增字段：

- `agent_instance_id`：本条消息对应的 Agent 实例 ID
- `agent_instance_name_snapshot`：发送当时的 Agent 名称快照，可选

语义：

- 用户消息与助手消息都写入本次选择的 `agent_instance_id`
- 助手消息必须记录实际请求的 Agent 实例
- 即使 Agent 实例后续改名或删除，历史消息仍能通过快照展示当时使用的是哪个实例

建议索引：

- `idx_agent_msg_agent_instance_create_time(agent_instance_id, create_time)`
- `idx_agent_msg_conversation_agent_order(conversation_id, agent_instance_id, message_order)`

## 5.5 API Key 加密策略

API Key 必须加密落库，禁止明文存储。

建议一期实现：

- 使用 AES-GCM 加密 API Key
- 加密密钥从配置读取，例如 `agent.api-key-secret`
- 数据库存储格式建议包含版本号和 IV，例如：
  - `v1:{base64(iv)}:{base64(ciphertext)}`
- 后端日志永远不打印完整 API Key
- OpenAPI VO 不返回 `api_key_cipher`

配置注意：

- `agent.api-key-secret` 不能提交真实生产密钥
- 本地开发可提供默认占位密钥，但生产必须显式配置
- 如果密钥丢失，历史 API Key 无法解密，需要重新录入

## 6. 后端接口设计

接口归类到 admin 边界，前缀建议：

- `/api/admin/agent/instances/**`

遵循项目约束：

- 仅使用 GET / POST
- 不使用 `@PathVariable`
- admin Controller 方法必须添加稳定 `operationId`

## 6.1 Agent 管理接口

### 概览统计

- `GET /api/admin/agent/instances/overview`
- 参数：无
- 返回：Agent 总数、健康数、异常数、今日会话数、今日消息数、平均延迟
- operationId：`getAgentInstanceOverview`

### 实例列表

- `GET /api/admin/agent/instances`
- 参数：
  - `keyword`
  - `enabled`
  - `healthStatus`
- 返回：Agent 实例列表
- operationId：`listAgentInstances`

### 实例详情

- `GET /api/admin/agent/instance/detail`
- 参数：`id`
- 返回：Agent 实例详情，不包含完整 API Key
- operationId：`getAgentInstanceDetail`

### 新增实例

- `POST /api/admin/agent/instance/create`
- 入参：`name`、`code`、`baseUrl`、`apiKey`、`defaultModel`、`description`、`enabled`
- 返回：新增后的实例详情
- operationId：`createAgentInstance`

### 编辑实例

- `POST /api/admin/agent/instance/update`
- 入参：`id`、`name`、`code`、`baseUrl`、`apiKey`、`defaultModel`、`description`、`enabled`
- 说明：`apiKey` 为空表示不修改
- 返回：编辑后的实例详情
- operationId：`updateAgentInstance`

### 启停实例

- `POST /api/admin/agent/instance/update-enabled`
- 入参：`id`、`enabled`
- 返回：`R<Void>`
- operationId：`updateAgentInstanceEnabled`

### 删除实例

- `POST /api/admin/agent/instance/delete`
- 入参：`id`
- 返回：`R<Void>`
- operationId：`deleteAgentInstance`

删除约束：

- 如果实例已被消息引用，建议只做逻辑删除
- 历史消息仍保留 `agent_instance_id` 与快照信息

### 单个健康检测

- `POST /api/admin/agent/instance/check`
- 入参：`id`
- 返回：健康检测结果
- operationId：`checkAgentInstance`

### 批量健康检测

- `POST /api/admin/agent/instances/check`
- 入参：可为空或实例 ID 列表
- 返回：各实例检测结果
- operationId：`checkAgentInstances`

### 模型列表

- `GET /api/admin/agent/instance/models`
- 参数：`id`
- 返回：所选 Agent 实例的模型列表
- operationId：`listAgentInstanceModels`

说明：

- 后端读取实例 API Key 并解密
- 不允许前端传 API Key

## 6.2 调试台接口调整

### 创建会话

现有：

- `POST /api/admin/agent/conversation/create`

入参调整：

- 新增 `agentInstanceId`
- `model` 继续可选

行为：

- 校验 Agent 实例存在且启用
- 写入 `agent_conversation.agent_instance_id`

### 流式对话

现有：

- `POST /api/admin/agent/chat/stream`

入参调整：

- 删除 `baseUrl`
- 删除 `apiKey`
- 新增 `agentInstanceId`
- 保留 `conversationId`
- 保留 `message`
- 保留 `model`

行为：

1. 校验会话归属当前管理员
2. 校验 Agent 实例存在且启用
3. 后端读取实例 `base_url` 并解密 `api_key_cipher`
4. 用户消息写入 `agent_instance_id`
5. 调用 Hermes Agent
6. 助手消息写入 `agent_instance_id`
7. 更新会话 `agent_instance_id` 为最近使用实例

### 连接检测与模型接口

现有通过 `baseUrl`、`apiKey` 的检测接口应逐步废弃：

- `POST /api/admin/agent/connection/check`
- `POST /api/admin/agent/connection/models`

新方案中调试台使用：

- `POST /api/admin/agent/instance/check`
- `GET /api/admin/agent/instance/models`

为了兼容一期前端，可以短期保留旧接口，但新页面不再调用。

## 7. 前端实现策略

## 7.1 Agent 管理页目录建议

新增：

- `admin-frontend/src/pages/system/AgentManagementPage.tsx`
- `admin-frontend/src/pages/system/agent-management/agent-types.ts`
- `admin-frontend/src/pages/system/agent-management/components/AgentOverviewCards.tsx`
- `admin-frontend/src/pages/system/agent-management/components/AgentInstanceToolbar.tsx`
- `admin-frontend/src/pages/system/agent-management/components/AgentInstanceTable.tsx`
- `admin-frontend/src/pages/system/agent-management/components/AgentInstanceGrid.tsx`
- `admin-frontend/src/pages/system/agent-management/components/AgentInstanceDialog.tsx`

原则：

- 管理页使用现有 shadcn 组件体系
- 列表、表单、状态卡片优先使用现有 `Card`、`Table`、`Button`、`Badge`、`Dialog`、`Input`、`Switch`
- 不复用调试台聊天 CSS

## 7.2 调试台改造

调试台左侧连接设置改为：

- Agent 实例选择器
- 当前实例状态展示
- 刷新健康状态
- 拉取模型
- 模型选择 / 手动输入模型

移除或隐藏：

- Hermes Base URL 手动输入
- API Key 手动输入

保留：

- 会话列表
- 新建会话
- 模型选择
- 流式消息渲染
- 工具调用展示
- 回到底部按钮

## 8. 统计口径

### 今日会话数

建议口径：

- 统计当天 `agent_conversation.create_time` 在今日范围内的会话数
- 或统计当天存在消息的 distinct conversation

推荐一期使用：

- `count(distinct conversation_id)` from `agent_message`
- 条件：`create_time >= 今日 00:00`，`is_deleted = 0`

原因：

- 更贴近“今天实际被使用的会话”
- 老会话今天继续对话也会计入

### 今日消息数

- `count(*)` from `agent_message`
- 条件：`create_time >= 今日 00:00`，`is_deleted = 0`

### Agent 今日会话数

- `count(distinct conversation_id)` from `agent_message`
- 条件：
  - `agent_instance_id = 当前实例`
  - `create_time >= 今日 00:00`
  - `is_deleted = 0`

### 健康 Agent 数

- `agent_instance.enabled = true`
- `agent_instance.health_status = ONLINE`
- `is_deleted = 0`

## 9. 安全与审计

## 9.1 API Key 安全

- API Key 必须加密落库
- 前端永不接收完整 API Key
- 后端日志不得打印完整 API Key
- 编辑实例时 API Key 留空表示不修改
- 删除实例不应物理删除历史消息

## 9.2 操作审计

以下 Service 方法应标注 `@OperationLog`：

- 新增 Agent 实例
- 编辑 Agent 实例
- 启停 Agent 实例
- 删除 Agent 实例
- 批量健康检测可按需记录

## 9.3 权限影响

新增 `/api/admin/agent/instances/**` 接口后：

- 不写权限数据迁移
- 后端启动后由开发人员手动运行：
  - `python script/sync_permissions_from_openapi.py`

新增菜单后：

- 超级管理员开发者模式可见
- 普通角色需要在后台菜单管理中手动添加菜单项并分配权限

## 10. 数据迁移策略

本方案需要新增 Flyway 迁移：

1. 创建 `agent_instance`
2. 创建 `agent_instance_health_log`
3. 为 `agent_conversation` 增加 `agent_instance_id`
4. 为 `agent_message` 增加 `agent_instance_id`
5. 为 `agent_message` 增加 `agent_instance_name_snapshot`
6. 增加必要索引

兼容历史数据：

- 现有会话和消息的 `agent_instance_id` 允许为空
- 历史消息展示为“未记录实例”
- 新消息必须写入 `agent_instance_id`

## 11. 实施顺序

建议按以下顺序实施：

1. 新建设计文档并确认字段和接口
2. 后端新增 Agent 实例表、健康日志表和字段迁移
3. 实现 API Key 加密/解密基础设施
4. 实现 Agent 实例 CRUD、健康检测、模型列表接口
5. 改造调试台后端接口，改用 `agentInstanceId`
6. 用户运行 `npm run generate:api`
7. 新增 Agent 管理前端页面
8. 改造 Agent 调试台实例选择器
9. 前后端构建验证
10. 后端启动后手动同步权限
11. 后台菜单管理中录入 Agent 管理菜单

## 12. 当前决策总结

- Agent 实例是共享核心模型，放 `domain/agent`
- Agent 管理入口属于 admin 边界
- API Key 必须加密落库，不允许明文存储
- 调试台不再接收前端传入的 `baseUrl`、`apiKey`
- 会话表记录最近使用 Agent 实例
- 消息表记录每条消息实际使用的 Agent 实例
- Agent 管理页提供集群概览、列表/卡片视图、实例新增与编辑
- 健康状态以实例表快照为主，健康日志表用于历史追踪
