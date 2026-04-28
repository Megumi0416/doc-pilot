# Admin Agent 调试台集成方案

创建日期：2026-04-28  
最后更新：2026-04-28  
影响范围：`admin-frontend/`、`spring-backend/`、`docs/`

## 1. 背景

当前仓库内已有一个独立 demo 工程 `hermes-api-webui/`，用于连接 Hermes Agent API 并验证流式对话能力。  
该 demo 具备以下可复用价值：

- 已验证 Hermes `/health`、`/v1/models`、`/v1/chat/completions` 的基本交互
- 已具备流式消息、推理内容、工具调用进度的前端展示逻辑
- 聊天主区域的布局与当前 `admin-frontend` 的页面视觉接近

但 demo 当前不适合直接搬入后台正式功能，原因如下：

- 代理能力依赖 Vite 运行时插件，只适用于本地开发，不适用于后台正式部署
- 会话与连接配置依赖浏览器 `localStorage`，无法实现管理员级别的会话持久化
- 工程是独立应用壳，不能直接嵌入 `admin-frontend` 的既有路由、权限与布局体系

因此，本次目标不是“嵌套 demo 工程”，而是“在保持后台接入规范的前提下，高保真迁移 demo 的聊天 UI、渲染链路与交互体验”。

## 2. 目标与边界

### 2.1 本次目标

在 `admin-frontend` 中新增一个“Agent 调试”页面，供后台管理员调试 Hermes Agent 连接与对话能力。

页面效果目标：

- 页面整体作为后台普通菜单页接入，与其他管理页面使用相同的主框架
- 右侧为聊天主界面，承载消息展示、发送输入、流式输出、工具调用展示
- 页面左侧靠边提供一个隐藏触发按钮，鼠标靠近时出现
- 点击后，从左往右弹出一个侧边栏，展示对话列表与连接设置
- 管理员可以在侧边栏中切换会话、新建会话、搜索历史对话、调整连接信息

### 2.2 本次不做

- 不复用 `web-frontend`
- 不把 Hermes 调试能力做成全站公共聊天组件库
- 不实现多管理员共享同一会话
- 不把 Hermes 连接配置做进“系统设置”通用页
- 不在本次引入复杂的权限细分（先沿用 admin 登录态 + 新增接口权限）

## 3. 总体方案

本次采用“前端高保真迁移 demo + 后端共享 Agent 核心能力 + admin 边界先行接入”的方案。

### 3.1 前端职责

`admin-frontend` 负责：

- 高保真保留 demo 的聊天 UI 结构与交互节奏
- 输入与流式状态管理
- 左侧隐藏触发按钮与侧边栏交互
- 会话列表加载、切换、新建、删除
- 连接检测与模型拉取
- 调用后端的流式代理接口并实时渲染返回内容

前端特例说明：

- 本次允许直接复用 demo 中的 UI 结构、样式类名与交互组织方式
- 本次允许引入 demo 中使用的 `streamdown` 作为流式 Markdown 渲染库
- 本次不强制把聊天区重写成 shadcn 组件拼装版本

### 3.2 后端职责

`spring-backend` 采用“共享 Agent 核心能力 + 各端边界独立接入”的方式实现：

- `com.docpilot.domain.agent`
  - 放前后台都可能复用的 Agent 核心数据模型与 Mapper
  - 当前包含会话、消息等持久化对象
  - 不放 admin/web 专属 DTO、VO、Service、Controller
- `com.docpilot.infra.agent`
  - 放 Hermes API 接入、目标地址校验、HTTP Client、流式读取与转发等基础设施能力
  - 不绑定 admin 登录态或 web 登录态
- `com.docpilot.common`
  - 继续只放通用协议、异常、分页等技术共性
  - 不放 Agent 会话、消息等业务模型
- `com.docpilot.admin`
  - 本次先实现后台 Agent 调试台接口
  - 负责根据当前管理员写入 `owner_type = ADMIN`、`owner_id = 当前管理员ID`
  - 负责后台权限、DTO/VO、Controller 与 Service 编排

后续 `web` 业务端接入 Agent 能力时，应新增 `com.docpilot.web` 边界下的接口与 Service，复用 `domain.agent` 与 `infra.agent`，但不复用后台登录态、后台权限模型或后台 DTO/VO。

## 4. 页面与交互设计

## 4.1 路由与菜单

新增后台页面路由：

- 路径建议：`/system/agent-debug`
- 标题建议：`Agent调试`
- 图标建议：`Bot`

说明：

- 页面加入 `admin-frontend/src/routes.tsx`
- 超级管理员开发者模式会自动看到该页面
- 普通角色如需可见，仍需开发人员在后台“菜单管理”中手动新增菜单项

## 4.2 页面布局

页面内部采用“两层结构”：

1. 外层仍是后台主布局 `MainLayout`
2. 页面内容区内部再分为：
   - 顶部状态条
   - 中间消息滚动区
   - 底部输入区

左侧会话管理不常驻展示，而是保持 demo 风格的“左侧滑出式侧栏”。

实现要求：

- 在后台内容区内部保留 demo 的 `app-frame / chat-sidebar / chat-main` 这类结构
- 只把最外层应用壳替换为后台页面容器
- 左侧侧栏继续采用 demo 风格的自定义滑出层，而不是改写为 shadcn `Sheet`

## 4.3 左侧隐藏触发按钮

交互要求：

- 默认只在页面左缘弱显或 hover/focus 时显现
- 桌面端固定在聊天区左侧中部
- 移动端退化为顶部普通按钮
- 点击后打开左侧会话栏

## 4.4 左侧会话栏内容

侧边栏包含以下区块：

- 新建会话按钮
- 对话搜索框
- 对话列表
- 当前连接设置
  - Hermes Base URL
  - API Key
  - 模型选择 / 模型文本输入
- 健康检测 / 拉取模型 / 清空当前会话等操作

## 4.5 聊天主区域

聊天主区域保留 demo 的核心体验，并尽量按 demo 原结构迁移：

- 欢迎态：无消息时展示标题、快捷提示词、输入框
- 会话态：有消息时展示消息列表与底部停靠输入框
- 消息类型：
  - 用户消息
  - 助手消息
  - 推理内容折叠区
  - 工具调用卡片
  - 错误提示

渲染策略：

- Markdown 必须使用 demo 中的 `streamdown`
- 工具调用卡片优先沿用 demo 的结构与视觉节奏
- 页面 CSS 允许直接从 demo 复制并做最小适配
- 只对与后台主布局冲突的部分做局部改写，不主动重设计

## 5. 数据模型设计

Agent 会话与消息后续需要被后台调试台和业务前台共同使用，因此数据模型放在 `domain/agent`，表名不使用 `admin_` 前缀。
后台调试台只通过 `owner_type`、`owner_id`、`scene` 约束自己的数据范围。

## 5.1 会话表

新增表：`agent_conversation`

建议字段：

- `id`
- `owner_type`：会话归属类型，当前后台调试台使用 `ADMIN`，后续业务端可扩展为 `WEB`
- `owner_id`：归属主体 ID，后台为管理员 ID，业务端为业务用户 ID
- `scene`：会话场景，必填，用于区分不同 Agent 使用入口；当前后台调试台使用 `ADMIN_DEBUG`
- `title`：会话标题
- `model`：该会话最近使用模型
- `message_count`：消息数量，便于列表展示
- `last_message_at`：最后一条消息时间
- `is_deleted`
- `create_time`
- `update_time`

说明：

- 会话标题在首次用户提问后自动生成，可后续支持重命名
- 后台调试台按 `owner_type = ADMIN`、`owner_id = 当前管理员ID`、`scene = ADMIN_DEBUG` 隔离会话
- 后续前台业务端应使用自己的 `owner_type`、`owner_id` 与 `scene`，不要复用后台会话边界
- 建议增加联合索引：`idx_owner_scene_last_message(owner_type, owner_id, scene, last_message_at)`

## 5.2 消息表

新增表：`agent_message`

建议字段：

- `id`
- `conversation_id`
- `role`：`user` / `assistant`
- `content`：主文本内容
- `reasoning_content`：推理文本
- `tool_calls_json`：工具调用与进度事件 JSON
- `model`：本条助手消息使用模型
- `error_message`：请求失败或主动停止时的说明
- `message_order`：同一会话内顺序号
- `is_deleted`
- `create_time`
- `update_time`

说明：

- 不单独拆工具调用子表，先使用 JSON 存储，降低一期复杂度
- 后端在流式返回完成后落库最终内容
- 若中途停止或失败，允许保存部分输出与错误信息
- 消息归属通过 `conversation_id` 关联会话表，不在消息表重复保存 owner 信息
- 建议增加联合索引：`idx_conversation_order(conversation_id, message_order)`

## 5.3 连接配置存储策略

一期不新增数据库表保存 Hermes 连接配置。

策略：

- `baseUrl`、`apiKey`、`model` 由当前页面输入维护
- 非流式 CRUD 接口只持久化会话与消息
- 流式发送时由前端把连接配置随请求带给后端

这样做的原因：

- 避免将敏感 API Key 先期落库存储
- 减少一期表结构与加密设计成本
- 更贴合“管理员调试工具”的短周期使用场景

后续若需要“管理员级配置记忆”，可再新增独立偏好表或加密配置表

## 6. 后端接口设计

本次对外暴露的是后台调试台接口，Controller 统一归类到 `com.docpilot.admin.controller`，前缀统一为：

- `/api/admin/agent/**`

说明：

- Controller/DTO/VO 属于 admin 边界
- 会话与消息实体、Mapper 属于 `domain/agent`
- Hermes 请求、地址校验、流式代理属于 `infra/agent`
- 后台接口固定写入 `owner_type = ADMIN`、`scene = ADMIN_DEBUG`，不允许前端传入覆盖

遵循项目约束：

- 仅使用 `GET` / `POST`
- 不使用 `@PathVariable`
- admin Controller 方法必须显式声明 `operationId`

## 6.1 会话列表

- `GET /api/admin/agent/conversations`
- 参数：`keyword`（可选）
- 返回：当前管理员的会话摘要列表

## 6.2 会话详情

- `GET /api/admin/agent/conversation/detail`
- 参数：`id`
- 返回：会话基础信息 + 全量消息列表

## 6.3 新建会话

- `POST /api/admin/agent/conversation/create`
- 入参：可为空或包含 `title` / `model`
- 返回：新建后的会话摘要

## 6.4 删除会话

- `POST /api/admin/agent/conversation/delete`
- 入参：`id`
- 返回：`R<Void>`

## 6.5 健康检测

- `POST /api/admin/agent/connection/check`
- 入参：`baseUrl`、`apiKey`
- 返回：标准检测结果

## 6.6 模型列表

- `POST /api/admin/agent/connection/models`
- 入参：`baseUrl`、`apiKey`
- 返回：模型列表

## 6.7 流式对话

- `POST /api/admin/agent/chat/stream`
- 入参：
  - `conversationId`
  - `message`
  - `baseUrl`
  - `apiKey`
  - `model`
- 返回：`text/event-stream`

行为：

1. 校验当前会话满足 `owner_type = ADMIN`、`owner_id = 当前管理员ID`、`scene = ADMIN_DEBUG`
2. 将用户消息先写入数据库
3. 查询当前会话历史消息，构造 Hermes 请求上下文
4. 调用 Hermes `/v1/chat/completions`
5. 将 Hermes 的内容增量、推理增量、工具进度事件流式转发给前端
6. 流结束后写入助手消息
7. 若是会话首轮消息，则自动根据首条用户消息生成标题

## 7. 流式转发设计

demo 目前通过前端开发服务器代理 Hermes。本次改为后端实现代理。

建议实现方式：

- 使用 Java 17 `HttpClient`
- 后端请求头携带 `Authorization: Bearer ...`
- 对 `/health`、`/v1/models` 使用普通 HTTP 请求
- 对 `/v1/chat/completions` 使用流式读取并写出 `SseEmitter` 或 `StreamingResponseBody`

推荐优先：

- 普通请求：`HttpClient#send`
- 流式请求：`HttpClient#send` + `InputStream` 逐段转发
- Spring MVC 输出：`StreamingResponseBody`

原因：

- `StreamingResponseBody` 更接近当前项目 MVC 风格
- 前端可继续用 `fetch` 读取 `ReadableStream`
- 不需要引入 WebFlux

## 8. 上下文处理策略

上下文不再依赖前端本地拼接，而由后端统一基于数据库消息重建。

发送流程：

1. 前端只提交“当前会话 ID + 本次用户输入 + 当前连接配置”
2. 后端按 `message_order` 读取该会话全部历史消息
3. 转换为 Hermes 所需 `messages`
4. 追加本次用户消息
5. 发给 Hermes

优点：

- 会话切换后上下文稳定
- 刷新页面后仍可继续对话
- 避免前端状态漂移导致上下文不一致

## 9. 安全与约束

## 9.1 数据隔离

- 后台调试台会话严格按 `owner_type = ADMIN`、`owner_id = 当前管理员ID`、`scene = ADMIN_DEBUG` 隔离
- 消息访问必须先校验所属会话，不能只按 `conversation_id` 直接读取
- 非所属管理员访问会话详情或发送消息时返回无权限/不存在
- 后续业务端必须使用自己的 owner 与 scene 过滤条件，不能复用后台调试场景数据

## 9.2 Hermes 地址校验

后端需至少校验：

- 仅允许 `http` / `https`
- 目标 URL 必须能被标准化解析
- 拒绝空地址与非法协议

一期先不做更复杂的白名单策略，但需要保留后续扩展空间

## 9.3 API Key 策略

- 一期不落库
- 仅随管理员当次请求传给后端
- 后端日志中不得打印完整 API Key

## 10. 前端实现策略

## 10.1 目录建议

新增目录建议：

- `admin-frontend/src/pages/system/AgentDebugPage.tsx`
- `admin-frontend/src/pages/system/agent-debug/*`

拆分建议：

- `AgentDebugPage.tsx`：页面容器
- `agent-types.ts`：页面内部类型
- `agent-stream.ts`：流式请求与事件解析
- `components/ConversationSidebar.tsx`
- `components/AgentMessageList.tsx`
- `components/AgentComposer.tsx`
- `components/ToolCallCard.tsx`
- `agent-debug.css`

迁移策略：

- `hermes-api-webui/src/App.tsx` 的页面结构拆分到上述文件
- `hermes-api-webui/src/components/*` 尽量原样迁移
- `hermes-api-webui/src/index.css` 中与聊天页直接相关的样式提取到 `agent-debug.css`
- 与全站 `body/html/#root` 强绑定的样式不要直接复制，避免污染后台全局

## 10.2 API 调用策略

考虑到：

- 当前仓库要求不要自行执行 `npm run generate:api`
- 流式接口本身也不适合通过 Orval 的 axios 客户端消费

本次实现建议采用混合方式：

- 流式对话接口：页面内使用 `fetch` + `ReadableStream`
- 其余会话 CRUD / 健康检测 / 模型列表：可先使用 `AXIOS_INSTANCE`

后续在开发人员手动执行 `npm run generate:api` 后，可再将非流式接口切换为 generated endpoint 函数。

## 10.3 UI 高保真原则

本次前端实现遵循以下特例原则：

- 优先保留 demo 的视觉层级、留白、按钮形态、消息流排版和侧栏交互
- 优先复用 demo 中已经验证过的类名、布局结构、状态切换逻辑
- 不为了“统一后台组件风格”主动把聊天页改造成普通表单页
- 只在后台集成必须处做改动：路由接入、鉴权接入、API 地址改写、会话持久化接入

## 11. 数据库迁移与权限影响

## 11.1 Flyway

需要新增一个 Flyway 脚本，创建：

- `agent_conversation`
- `agent_message`

## 11.2 权限同步

由于会新增 `/api/admin/agent/**` 接口：

- 不要手工写数据库迁移插入权限数据
- 需要开发人员在后端启动后手动执行：
  - `python script/sync_permissions_from_openapi.py`

## 11.3 菜单录入

新增路由后：

- 超级管理员开发者模式可直接看到页面
- 普通角色如需配置菜单权限，需要开发人员手动在后台菜单管理中新增菜单项

## 12. 实施顺序

建议按以下顺序落地：

1. 新建设计文档并确认方案
2. 后端增加 `agent_conversation`、`agent_message` 表结构
3. 在 `domain/agent` 增加实体与 Mapper
4. 在 `infra/agent` 完成 Hermes 普通请求与流式代理基础设施
5. 在 `admin` 边界完成后台调试台 Service、Controller、DTO/VO
6. 完成会话/消息持久化与后台 owner/scene 隔离
7. `admin-frontend` 新增页面与路由
8. 接入会话列表、发送消息、流式展示、左侧抽屉
9. 后端编译与前端构建验证

## 13. 当前决策总结

本次采用以下一期决策：

- 以 `admin-frontend` 为唯一前端集成目标
- 不搬 demo 工程壳，但高保真迁移其聊天 UI 与样式
- 左侧采用隐藏触发按钮 + demo 风格滑出式会话栏
- 会话与消息持久化放 `domain/agent`，不放后端 admin 专属模型
- Hermes API 接入与流式代理基础设施放 `infra/agent`
- 后台调试台固定使用 `owner_type = ADMIN`、`scene = ADMIN_DEBUG`
- Hermes 代理从前端 Vite 插件迁移到 Spring Boot 后端
- API Key 一期不落库，只随当次请求传输
- 上下文由后端按会话历史统一拼接
- Markdown 流式渲染固定使用 demo 中的 `streamdown`

以上方案能在最小侵入现有后台架构的前提下，把 demo 能力落成正式的“管理员 Agent 调试台”。
