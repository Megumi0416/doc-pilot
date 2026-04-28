# 大模型管理与通用 Playground 方案

创建日期：2026-04-28
最后更新：2026-04-28
影响范围：`spring-backend/`、`admin-frontend/`、`web-frontend/`、`hermes-api-webui/`、`docs/`

## 1. 背景

当前仓库已经具备两块可直接复用的基础：

- 后端已存在 `domain/agent` 持久化模型与 `infra/agent` 上游调用封装
- admin 端已落地 [Agent 管理页](../admin-frontend/src/pages/system/AgentManagementPage.tsx) 与 [Agent 调试页](../admin-frontend/src/pages/system/AgentDebugPage.tsx)
- 仓库内还有独立的 `hermes-api-webui/`，其聊天 UI、流式渲染和本地会话体验较成熟

但这套现状与本次需求仍有明显差距：

- 当前管理对象是“Agent 实例”，而本次要管理的是“模型配置”
- 当前上游调用能力主要围绕 `/health`、`/v1/models`、`/v1/chat/completions`
- 当前 admin 调试台会把会话和消息持久化到数据库
- 当前 web 端还没有对应的大模型使用入口

本次希望新增一个“大模型管理页面”，统一管理多个提供商的模型配置，并提供一个可同时被 admin 与 web 使用的通用 playground。

## 2. 目标与边界

### 2.1 本次目标

本次目标包括：

- 新增“大模型配置中心”，按模型维度管理多个提供商的接入配置
- 每条配置至少支持：模型名称、提供商、Base URL、API Key、协议类型、备注、启用状态、排序值
- 新增“模型自动发现”能力：输入 Base URL 与协议后，优先通过 `/v1/models` 自动拉取模型列表
- 若上游不提供 `/v1/models`，允许管理员手动填写模型名称
- 预留 token 消耗计费字段，但本期不与积分系统联动
- 新增一个通用 playground，建议复用 `hermes-api-webui` 的聊天界面风格
- playground 不保存数据库消息，仅保存浏览器本地会话，并支持清空对话
- admin 端和 web 端都能使用同一套后端协议能力

### 2.2 本次不做

- 不做模型自动负载均衡
- 不做多提供商统一结算
- 不做与用户积分系统的真实扣费联动
- 不做前台用户直接维护 Base URL / API Key 的开放式能力
- 不把共享数据库实体直接塞入 `infra`

## 3. 核心结论

## 3.1 管理对象应从“Agent 实例”切换为“模型配置”

当前 `agent_instance` 更适合描述一个 Hermes 风格上游实例，而不是一个对外可直接使用的模型配置。

本次需求的管理粒度是：

- 一个提供商下的某个具体模型
- 该模型对应的协议类型
- 该模型的固定调用地址与密钥
- 该模型的备注和计费方式

因此不建议直接在 `agent_instance` 表上继续追加大量字段硬改，而应新建独立的大模型配置模型。

## 3.2 共享业务数据应放 `domain`，协议适配应放 `infra`

用户提出“admin 端和 web 端都会用到，考虑放到 infra 包中”，这个方向只应部分成立。

建议拆分为：

- `domain/llm`
  - 放共享数据库实体与 Mapper
  - 例如 `LlmModelConfig`
- `infra/llm`
  - 放协议枚举、模型发现、流式请求、API Key 加解密、上游适配器
- `admin`
  - 放模型管理页与后台管理接口
- `web`
  - 放前台模型选择和 playground 使用接口

原因：

- `infra` 的职责是技术基础设施，不应直接承载“模型配置”这类共享业务数据
- 模型配置会被 admin/web 两端共同读取和引用，符合 `domain` 定位
- 协议差异处理、上游 HTTP 请求、流式解析则天然属于 `infra`

一句话总结：

- “模型配置”是共享业务对象，放 `domain`
- “协议适配”是基础设施能力，放 `infra`

## 4. 总体架构

建议新增如下分层：

- `com.docpilot.domain.llm`
  - `model/entity/LlmModelConfig.java`
  - `mapper/LlmModelConfigMapper.java`
- `com.docpilot.infra.llm`
  - `LlmApiKeyCipher`
  - `LlmProtocolType`
  - `LlmModelDiscoveryClient`
  - `LlmChatClient`
  - `OpenAiCompatibleChatClient`
  - `OpenAiResponsesClient`
- `com.docpilot.admin`
  - 后台模型管理 Controller / Service / DTO / VO
  - 后台 playground 流式接口
- `com.docpilot.web`
  - 前台可用模型列表接口
  - 前台 playground 流式接口

与现有模块关系如下：

- `domain/agent` 保留给已有 Agent 调试能力
- `infra/agent` 可参考其实现方式，但本次不建议继续沿用 `HermesAgentClient` 命名
- 可考虑抽取公共请求处理逻辑，或新增平行的 `infra/llm`

## 5. 数据模型设计

建议新增表：`llm_model_config`

字段建议如下：

- `id`
- `provider`：提供商标识，例如 `OPENAI`、`AZURE_OPENAI`、`OPENROUTER`、`SILICONFLOW`
- `display_name`：展示名称，例如“OpenAI GPT-5.4 正式”
- `model_name`：实际模型名，例如 `gpt-5.4`
- `base_url`：API 基础地址
- `api_key_cipher`：加密后的 API Key
- `api_key_mask`：脱敏后的 API Key
- `protocol_type`：协议类型，建议枚举
- `remark`：备注
- `enabled`：是否启用
- `sort_order`：排序值
- `input_points_per_1k_token`：每 1k 输入 token 消耗积分
- `output_points_per_1k_token`：每 1k 输出 token 消耗积分
- `last_models_json`：最近一次自动发现到的模型列表缓存
- `last_discovered_at`：最近一次发现模型时间
- `is_deleted`
- `create_time`
- `update_time`

说明：

- 计费字段建议拆成输入和输出两项，而不是只保留一个总价字段
- 即使本期不接积分系统，结构上也应一次性预留完整
- `base_url` 不加密，便于排查问题；`api_key_cipher` 必须加密落库

索引建议：

- `uk_llm_model_config_provider_model_name_base_url_active`
- `idx_llm_model_config_enabled_sort_order`
- `idx_llm_model_config_update_time`

## 6. 协议设计

## 6.1 协议类型枚举

建议一期先支持两种协议：

- `CHAT_COMPLETIONS`
  - 对应 `/v1/chat/completions`
- `RESPONSES`
  - 对应 `/v1/responses`

补充说明：

- 模型发现接口通常应使用 `/v1/models`
- 不是 `/v1/model`
- OpenAI Responses API 的路径通常是 `/v1/responses`
- 不是 `/v1/response`

## 6.2 协议客户端抽象

建议抽象统一接口：

- `discoverModels(baseUrl, apiKey, protocolType)`
- `checkConnection(baseUrl, apiKey, protocolType)`
- `streamChat(request, outputStream, capture)`

其中：

- `discoverModels` 负责自动拉取模型列表
- `checkConnection` 负责连通性校验
- `streamChat` 负责把前端传来的消息、system prompt、temperature 等参数转成上游协议请求

## 6.3 模型自动发现策略

管理员新增模型配置时：

1. 输入 `baseUrl`
2. 选择协议类型
3. 输入 API Key
4. 点击“获取模型列表”
5. 后端优先请求 `/v1/models`
6. 成功则返回可选模型列表
7. 失败则前端允许切换为手动填写模型名称

这里不建议把“是否支持自动发现”做成硬编码字段，而应由后端发现请求结果驱动。

## 6.4 连接检测策略

不建议继续沿用当前 `HermesAgentClient` 那种强依赖 `/health` 的策略。

更稳妥的一期策略是：

- 优先调用 `/v1/models` 判断连接与鉴权是否有效
- 对确实存在 `/health` 的兼容服务，可额外支持健康检查
- 对不支持 `/health` 的提供商，不视为异常

## 7. 后端接口设计

## 7.1 admin 端接口

前缀建议：

- `/api/admin/llm/**`

接口建议包括：

- `GET /api/admin/llm/models`
  - 模型配置列表
- `GET /api/admin/llm/model/detail`
  - 配置详情
- `POST /api/admin/llm/model/create`
  - 新增模型配置
- `POST /api/admin/llm/model/update`
  - 编辑模型配置
- `POST /api/admin/llm/model/update-enabled`
  - 启停模型
- `POST /api/admin/llm/model/delete`
  - 删除模型
- `POST /api/admin/llm/model/discover`
  - 按 Base URL + 协议拉取模型列表
- `POST /api/admin/llm/model/check`
  - 检测连接
- `POST /api/admin/llm/playground/stream`
  - 后台 playground 流式对话

## 7.2 web 端接口

前缀建议：

- `/api/v1/llm/**`

接口建议包括：

- `GET /api/v1/llm/models`
  - 前台可用模型列表，只返回已启用且允许前台使用的配置
- `POST /api/v1/llm/playground/stream`
  - 前台 playground 流式对话

说明：

- web 端不应暴露完整后台管理字段
- 不应返回 `apiKeyMask`、`baseUrl` 等敏感或运维向信息
- 仅返回选择模型所需的最小字段

## 8. admin 页面方案

## 8.1 模型管理页

建议新增页面：

- 路由：`/llm/models`
- 标题：`模型管理`

页面结构建议：

1. 顶部概览卡片
2. 中部筛选与操作区
3. 下方模型列表
4. 新增/编辑弹窗

概览卡片建议展示：

- 模型总数
- 已启用模型数
- 提供商数量
- 支持自动发现的模型数

列表字段建议：

- 展示名称
- 模型名
- 提供商
- 协议
- Base URL
- 启用状态
- 备注
- 输入计费
- 输出计费
- 最后发现时间
- 操作

## 8.2 新增/编辑弹窗

字段交互建议：

- 展示名称：必填
- 提供商：必填，可选输入框或枚举下拉
- Base URL：必填
- API Key：新增必填，编辑可留空
- 协议类型：必填
- 获取模型列表按钮
- 模型下拉选择
- 手动填写模型名入口
- 备注
- 输入积分/1k token
- 输出积分/1k token
- 启用状态

关键交互：

- 拉取模型成功：优先使用下拉
- 拉取模型失败：显示错误信息并允许手动填写模型名
- 编辑时不回显完整 API Key，仅显示脱敏值

## 9. Playground 方案

## 9.1 复用策略

playground 建议优先复用 `hermes-api-webui/` 的聊天界面设计与交互节奏。

优先复用内容：

- 中部聊天区
- 流式消息渲染
- reasoning 展示
- tool call 展示
- 输入框布局
- 停止生成

不直接复用内容：

- 左侧消息记录栏
- 聊天搜索
- 多会话列表
- 本地填写 Base URL / API Key 的连接设置

## 9.2 本次目标形态

新 playground 建议改造成：

- 左侧不再是“历史消息栏”
- 左侧改为“参数设置栏”
- 中间保留聊天区
- 当前会话仅保存在浏览器 `localStorage`
- 提供“清除对话”按钮

参数设置栏建议包含：

- 模型选择
- temperature
- system prompt
- 后续可扩展 `top_p`
- 后续可扩展 `max_output_tokens`

## 9.3 数据持久化策略

本次 playground 会话不落数据库。

仅保存在浏览器本地：

- 当前对话消息
- 当前选中模型
- 当前 system prompt
- 当前 temperature

本地存储建议：

- admin 与 web 使用不同的 localStorage key
- key 中带上页面作用域，避免互相污染

示例：

- `admin-llm-playground:v1`
- `web-llm-playground:v1`

## 10. admin 与 web 的职责拆分

## 10.1 admin 端

admin 端负责：

- 管理模型配置
- 调试模型配置
- 检测连接
- 试用 playground

admin 端可以看到：

- provider
- baseUrl
- apiKeyMask
- 计费字段
- 内部备注

## 10.2 web 端

web 端负责：

- 选择可用模型
- 使用 playground 或业务化调用入口

web 端不建议具备：

- 直接维护 Base URL
- 直接维护 API Key
- 编辑协议类型
- 编辑内部备注和计费策略

原因：

- 前台开放这些字段会带来安全风险
- 不符合 admin / web 边界分工
- 也会显著增加权限与审计复杂度

如果未来确实需要让 web 端用户拥有自定义模型接入能力，应单独设计“用户级模型配置”方案，而不是直接复用后台管理模型。

## 11. 与现有代码的关系

## 11.1 可复用部分

可直接复用或参考：

- [spring-backend/src/main/java/com/docpilot/infra/agent/HermesAgentClient.java](../spring-backend/src/main/java/com/docpilot/infra/agent/HermesAgentClient.java)
  - 可参考其 Base URL 标准化、HTTP 请求、SSE 处理方式
- [admin-frontend/src/pages/system/AgentManagementPage.tsx](../admin-frontend/src/pages/system/AgentManagementPage.tsx)
  - 可参考其管理页布局、列表、弹窗交互
- [admin-frontend/src/pages/system/AgentDebugPage.tsx](../admin-frontend/src/pages/system/AgentDebugPage.tsx)
  - 可参考其流式渲染、消息结构、工具调用展示
- [hermes-api-webui/src/App.tsx](../hermes-api-webui/src/App.tsx)
  - 可直接作为通用 playground 的 UI 原型

## 11.2 不建议直接沿用部分

不建议直接沿用：

- `agent_instance` 作为本次模型配置表
- admin 当前会话落库式调试台作为 playground 持久化方案
- 固定 `/health` 检测策略
- 只支持 `/v1/chat/completions` 的单协议实现

## 12. Flyway 与实施顺序

建议实施顺序如下：

1. 新建设计文档并确认字段与边界
2. 新增 `domain/llm` 实体与 Flyway 表结构
3. 新增 `infra/llm` 协议适配层
4. 实现 admin 端模型管理接口
5. 开发 admin 模型管理页面
6. 实现通用 playground 流式接口
7. 基于 `hermes-api-webui` 改造 admin playground
8. 新增 web 端模型列表与 playground 页面
9. 用户手动执行前端 `npm run generate:api`
10. 完成编译和页面联调验证

## 13. 当前决策总结

- 本次管理对象应定义为“模型配置”，而不是继续扩大 `agent_instance`
- 共享数据库实体应新建到 `domain/llm`
- 协议适配、模型发现、流式请求应放到 `infra/llm`
- admin 端负责管理，web 端负责受控使用
- 通用 playground 建议复用 `hermes-api-webui` 的 UI 设计
- playground 会话不落库，只保存在浏览器 localStorage
- 模型发现优先通过 `/v1/models`
- 一期协议先支持 `CHAT_COMPLETIONS` 与 `RESPONSES`
- 计费字段本期只保留结构，不与积分系统联动
