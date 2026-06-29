# 前台 Agent 工作台 MVP 方案

创建日期：2026-06-29  
最后更新：2026-06-29  
影响范围：`spring-backend/`、`web-frontend/`、`docs/`

## 1. 背景

后台已经完成 Agent 调试与 Agent 实例管理能力，管理员可以在后台验证 Hermes 连接、系统提示词注入、工作路径、文件上传下载与下载块渲染等能力。

这说明 Hermes 接入链路已经完成工程验证，但后台调试台仍然只是管理工具。下一步应将这条能力沉淀到业务前台，形成用户可直接使用的“文档助手 / Agent 工作台”。

本方案目标是定义第一期前台 Agent 工作台 MVP：用户可以创建会话、上传文档、与 Agent 对话，并下载 Agent 生成的文件。

## 2. 目标与边界

### 2.1 本次目标

第一期目标是打通前台用户侧的最小闭环：

- 前台用户登录后进入 Agent 工作台
- 用户可以创建、切换、查看自己的会话
- 每个会话拥有独立 Hermes 工作路径
- 用户可以上传文件到当前会话工作区
- 用户可以基于上传文件向 Agent 提问
- Agent 可以在会话工作区内生成文件
- 前端可以识别并渲染标准下载块
- 用户可以下载 Agent 输出文件
- 会话、消息、文件记录可持久化，刷新页面后可继续使用

### 2.2 本次不做

- 不把后台 Agent 调试台直接搬到 `web-frontend`
- 不让 `web-frontend` 调用 `/api/admin/**`
- 不复用后台菜单、RBAC、开发者模式或管理员登录态
- 不在第一期做多 Agent 选择器暴露给普通用户
- 不在第一期向普通用户暴露模型选择
- 不允许普通用户配置 Agent 实例、Hermes 连接信息或系统提示词
- 不做用户级写作偏好、输出偏好持久化；第一期只把用户输入视为本轮任务要求
- 不做复杂任务队列、异步批处理或长时间后台任务
- 不做团队空间、多用户协作或文件共享
- 不做计费拦截与套餐限制，后续可在积分系统落地后补充

## 3. 总体方案

前台 Agent 工作台采用“后台配置 Agent 实例，前台消费默认 Agent 能力”的架构。

后台职责：

- 继续维护 Hermes Agent 实例、API Key、系统提示词模板、默认父工作路径
- 控制哪些 Agent 实例可用于前台业务场景
- 控制前台默认 Agent 实例与默认模型
- 管理健康状态、模型、基础配置和运维排查

后端 web 边界职责：

- 提供 `/api/v1/**` 前台 Agent 接口
- 根据当前前台用户创建会话与工作路径
- 通过 Hermes 文件接口将用户上传文件写入当前会话工作区
- 将会话上下文、动态系统提示词、相对文件路径发送给 Hermes
- 标准化 Agent 输出文件的下载协议
- 持久化会话、消息、文件与 Hermes 调用记录

前台职责：

- 展示工作台、会话列表、消息流、文件列表和下载块
- 调用 `/api/v1/**` 接口
- 使用前台登录态，不接触 Hermes API Key
- 不接触 Agent 实例 ID、模型 ID、系统提示词模板等后台配置
- 不直接拼接 Hermes 绝对路径
- 只提交用户本轮任务意图、上传文件和基础会话操作

## 4. 核心架构边界

### 4.1 后端包边界

建议沿用当前单体应用多边界结构：

- `com.docpilot.domain.agent`
  - 放 Agent 会话、消息、文件、实例引用等可被 admin/web 共用的核心模型
  - 不放 admin/web 专属 Controller、DTO、VO
- `com.docpilot.infra.agent`
  - 放 Hermes Client、流式代理、文件上传下载适配、系统提示词渲染、工作路径生成等基础设施能力
  - 不依赖 admin/web 登录态
- `com.docpilot.admin`
  - 继续负责 Agent 实例管理与后台调试
  - 配置 Hermes URL、API Key、系统提示词模板、默认父工作路径
- `com.docpilot.web`
  - 新增前台 Agent 工作台接口与 Service 编排
  - 只处理 `/api/v1/**`
  - 通过 `WebSecurityUtils` 获取当前前台用户

### 4.2 前端边界

- `admin-frontend`
  - 只保留后台 Agent 调试与管理能力
  - 不承载普通用户工作台
- `web-frontend`
  - 新增前台 Agent 工作台页面
  - 只调用 `/api/v1/**`
  - 独立维护用户态、页面布局和 API 生成代码

## 5. 用户工作流

第一期用户路径如下：

1. 用户登录前台
2. 进入“文档助手”工作台
3. 系统自动创建或恢复最近一次会话
4. 用户上传文档
5. 后端将文件写入当前会话工作区，并记录文件元数据
6. 用户发送问题
7. 后端渲染动态系统提示词，构造 Hermes 请求
8. Hermes 读取会话工作区文件并生成回答或新文件
9. 后端将 Hermes 输出流式返回前端
10. 前端渲染文本、工具过程与文件下载块
11. 用户点击下载块下载生成文件

## 6. 工作路径设计

### 6.1 默认父工作路径

Agent 实例配置中保留默认父工作路径，例如：

```text
/opt/workspace
```

前台会话创建时，后端基于该父路径生成当前会话独立工作路径。

### 6.2 会话工作路径

建议格式：

```text
{parentWorkspace}/web/{userId}/{conversationId}
```

示例：

```text
/opt/workspace/web/10001/90001
```

说明：

- `parentWorkspace` 来自后台 Agent 实例配置
- `userId` 为当前前台用户 ID
- `conversationId` 为当前前台 Agent 会话 ID
- 后端保存实际工作路径，但前端不展示服务器绝对路径

### 6.3 Hermes 文件名协议

前台文件协议拆成三层，避免把服务器绝对路径暴露给前端，也避免把 Hermes 文件 API 的路径细节泄漏到页面层。

| 路径类型 | 示例 | 使用方 | 说明 |
|----------|------|--------|------|
| `workspacePath` | `/opt/workspace/web/10001/90001` | 后端、Hermes 执行环境 | 当前会话绝对工作路径，前端不展示、不传入 |
| `relativePath` | `outputs/result.xlsx` | 前端、数据库、下载块 | 相对于当前会话工作路径的路径，是前台对外统一协议 |
| `hermesFilePath` | `web/10001/90001/outputs/result.xlsx` | 后端调用 Hermes 文件 API | 相对于 Agent 实例默认父工作路径的路径，由后端内部转换 |

前端和数据库统一保存 `relativePath`。后端在调用 Hermes 文件上传、下载或提示模型输出文件时，再把 `relativePath` 转换为 Hermes 需要的路径。

传给模型理解的文件路径应优先使用当前会话工作路径下的相对路径。

例如当前会话工作路径为：

```text
/opt/workspace/web/10001/90001
```

用户上传文件实际路径为：

```text
/opt/workspace/web/10001/90001/uploads/report.docx
```

传给 Hermes 的文件名应为：

```text
uploads/report.docx
```

后端调用 Hermes 文件 API 时，可以按 Hermes 当前接口需要转换为：

```text
web/10001/90001/uploads/report.docx
```

Agent 输出文件如果是：

```text
/opt/workspace/web/10001/90001/outputs/result.xlsx
```

后端标准化后返回给前端的 `filename` 应为：

```text
outputs/result.xlsx
```

这条规则必须由后端强制处理，不能只依赖系统提示词提醒模型。前端不允许传 `/opt/workspace/...` 绝对路径，也不允许传 `web/{userId}/{conversationId}/...` 这类父工作路径相对路径。

## 7. 动态系统提示词设计

后台 Agent 实例只保存系统提示词模板，前台会话实际请求时由后端动态填充。

前台用户不提供、不编辑、不覆盖系统提示词。普通用户输入的内容只作为本轮任务要求进入请求，例如“帮我整理成 Excel”“语气更正式”“输出 PDF”。这些内容不能提升为 system prompt，也不能替代平台文件协议和安全约束。

示例模板：

```text
你正在为 {username} 处理文档。当前会话工作路径是 {workspacePath}。
文件名必须使用当前工作路径的相对路径，例如 uploads/input.docx 或 outputs/result.xlsx。
```

建议一期支持以下占位符：

| 占位符 | 含义 |
|--------|------|
| `{username}` | 当前前台用户名 |
| `{nickname}` | 当前前台用户昵称 |
| `{userId}` | 当前前台用户 ID |
| `{workspacePath}` | 当前会话绝对工作路径 |
| `{workspaceRelativeRoot}` | 相对路径根说明，固定为空或 `.` |
| `{conversationId}` | 当前会话 ID |
| `{uploadedFiles}` | 当前会话已上传文件的相对路径列表 |

渲染原则：

- 后端在每次发送 Hermes 请求前渲染模板
- 系统提示词模板只来自后台 Agent 实例配置
- 用户输入、文件名、文件列表等动态内容只能作为变量值或用户消息进入请求
- 用户输入不得被拼接成新的系统规则
- 未知占位符建议保留原样，便于发现配置错误
- 渲染后的系统提示词不直接返回前端
- 调试日志可以记录脱敏后的摘要，但不要泄漏敏感路径策略以外的信息

### 7.1 防注入要求

动态提示词渲染必须防止恶意字段注入和提示词注入。

基础要求：

- `username`、`nickname` 等用户可控字段必须做长度限制和控制字符清理
- 文件名、原始文件名、相对路径必须做路径安全校验，禁止换行注入、路径穿越和绝对路径
- `{uploadedFiles}` 不应直接拼接用户原始文件名，应使用后端生成并校验过的 `relativePath`
- 用户输入只能放在 user input 中，不得拼入系统提示词模板
- 模板占位符只允许白名单字段，不允许表达式、嵌套模板或任意变量访问
- 日志中不要输出完整系统提示词和用户上传文件的敏感内容

建议对动态变量统一做安全格式化：

```text
- uploaded file: uploads/20260629163020_a1b2c3.docx
```

而不是把用户原始文件名直接拼成自然语言规则。

### 7.2 每轮动态上下文

系统提示词可以分为两部分：

- 基础系统提示词：后台 Agent 实例模板渲染后的稳定部分
- 每轮运行时上下文：当前会话工作路径、当前已上传文件列表、DocPilot 文件协议、本轮输出文件规则

如果会话保存 `systemPromptSnapshot`，该快照只应表示基础系统提示词或安全处理后的提示词版本；`{uploadedFiles}` 这类会随会话变化的内容应在每轮请求时重新生成，不能只在会话创建时固定下来。

## 8. 文件上传设计

### 8.1 上传入口

前台文件上传接口归属于 web 边界：

- `POST /api/v1/agent/files/upload`

行为：

1. 校验当前用户登录态
2. 校验会话属于当前用户
3. 确认会话工作路径存在，不存在则创建
4. 将文件目标路径固定到当前会话工作路径的 `uploads/` 目录
5. 生成安全文件名，避免路径穿越
6. 通过 Hermes 文件接口上传到 Agent 工作区
7. 保存文件记录
8. 返回文件 ID、展示名、相对路径、大小、类型

### 8.2 文件名策略

建议将用户原始文件名与存储文件名分开：

- `originalName`：用户上传的原始文件名
- `storedName`：后端生成的安全文件名
- `relativePath`：传给 Hermes 和前端下载协议使用的相对路径

示例：

```text
originalName: 需求说明.docx
storedName: 20260629163020_a1b2c3.docx
relativePath: uploads/20260629163020_a1b2c3.docx
```

### 8.3 上传记录

上传成功后写入 `agent_file` 或等价文件表，便于：

- 前端刷新后恢复文件列表
- Hermes 请求前构造 `{uploadedFiles}`
- 下载时校验文件是否属于当前用户与当前会话
- 后续做存储清理和审计

说明：

- Spring 后端不直接信任前端传入的目标目录
- 前端第一期不传 `targetPath`
- 上传目录由后端固定为当前会话工作区下的 `uploads/`
- 后端负责把 `relativePath` 转换为 Hermes 文件 API 需要的路径

## 9. 文件下载设计

### 9.1 下载入口

建议提供统一下载接口：

- `GET /api/v1/agent/files/download`

参数：

- `conversationId`
- `filename`

其中 `filename` 必须是当前会话工作路径下的相对路径，例如：

```text
outputs/result.xlsx
```

禁止前端传服务器绝对路径。

### 9.2 下载校验

后端下载时必须校验：

1. 当前用户已登录
2. 会话属于当前用户
3. `filename` 是安全相对路径
4. 解析后的真实路径仍在当前会话工作路径内
5. 文件存在且不是目录

校验通过后返回文件流。

### 9.3 下载块协议

后端应将 Agent 输出中的文件引用标准化为前端稳定结构。

MVP 阶段采用“两阶段标准化”：

- 流式过程中：前端可以继续解析 `[file]relative/path.ext[/file]` 并即时渲染下载块
- 流结束后：后端解析助手完整内容，提取文件引用，校验路径并写入消息的 `files_json`
- 历史消息加载时：前端优先使用 `files_json` 渲染下载块，缺失时再兜底解析正文中的 `[file]...[/file]`

建议前端消息中的文件块结构：

```json
{
  "type": "file",
  "filename": "outputs/result.xlsx",
  "displayName": "result.xlsx",
  "downloadUrl": "/api/v1/agent/files/download?conversationId=90001&filename=outputs%2Fresult.xlsx",
  "mimeType": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "size": 24576
}
```

前端只基于该结构渲染下载块，不再从自然语言中猜测下载地址。

`[file]...[/file]` 标签内只允许当前会话工作区相对路径，例如：

```text
[file]outputs/result.xlsx[/file]
```

不允许：

```text
[file]/opt/workspace/web/10001/90001/outputs/result.xlsx[/file]
[file]web/10001/90001/outputs/result.xlsx[/file]
```

## 10. 会话与消息设计

### 10.1 会话表

如已有 `agent_conversation`，建议扩展前台所需字段；如尚未满足，则补充：

- `id`
- `owner_type`：前台使用 `WEB`
- `owner_id`：前台用户 ID
- `scene`：前台工作台使用 `WEB_WORKSPACE`
- `agent_instance_id`
- `title`
- `workspace_path`
- `message_count`
- `last_message_at`
- `is_deleted`
- `create_time`
- `update_time`

隔离规则：

- 前台所有查询固定 `owner_type = WEB`
- 前台所有查询固定 `owner_id = 当前用户 ID`
- 前台工作台固定 `scene = WEB_WORKSPACE`

### 10.2 消息表

如已有 `agent_message`，建议确保包含：

- `id`
- `conversation_id`
- `role`
- `content`
- `reasoning_content`
- `tool_calls_json`
- `files_json`
- `agent_instance_id`
- `model`
- `response_id`
- `error_message`
- `message_order`
- `is_deleted`
- `create_time`
- `update_time`

说明：

- `files_json` 保存本条消息识别出的标准文件块
- 助手消息应保存 Hermes response id，便于后续追踪
- 失败消息允许保存部分输出和错误说明

### 10.3 文件表

建议新增或扩展文件记录表：

- `id`
- `conversation_id`
- `owner_type`
- `owner_id`
- `file_role`：`UPLOAD` / `OUTPUT`
- `original_name`
- `stored_name`
- `relative_path`
- `mime_type`
- `size_bytes`
- `source_message_id`
- `is_deleted`
- `create_time`
- `update_time`

说明：

- 用户上传文件记录为 `UPLOAD`
- Agent 生成文件记录为 `OUTPUT`
- `source_message_id` 可关联生成该文件的助手消息

## 11. 后端接口设计

前台接口统一归属 `/api/v1/**`，不使用 `/api/admin/**`。

遵循仓库规范：

- 仅使用 `GET` / `POST`
- 不使用 `@PathVariable`
- DTO/VO 字段补齐 `@Schema`
- web OpenAPI 由 `/api-docs/web` 生成

### 11.1 会话接口

#### 会话列表

- `GET /api/v1/agent/conversations`
- 参数：`keyword` 可选
- 返回：当前用户的会话摘要列表

#### 会话详情

- `GET /api/v1/agent/conversation/detail`
- 参数：`conversationId`
- 返回：会话信息、消息列表、文件列表

#### 创建会话

- `POST /api/v1/agent/conversation/create`
- 入参：`title` 可选
- 返回：新建会话摘要

#### 删除会话

- `POST /api/v1/agent/conversation/delete`
- 入参：`conversationId`
- 返回：`R<Void>`

### 11.2 文件接口

#### 上传文件

- `POST /api/v1/agent/files/upload`
- 入参：`conversationId`、`file`
- 返回：文件记录

#### 文件列表

- `GET /api/v1/agent/files`
- 参数：`conversationId`
- 返回：当前会话文件列表

#### 下载文件

- `GET /api/v1/agent/files/download`
- 参数：`conversationId`、`filename`
- 返回：文件流

### 11.3 对话接口

#### 发送消息

- `POST /api/v1/agent/chat/stream`
- 入参：
  - `conversationId`
  - `message`
  - `fileIds` 可选
- 返回：`text/event-stream`

行为：

1. 校验会话属于当前用户
2. 获取前台默认 Agent 实例
3. 创建或确认会话工作路径
4. 渲染动态系统提示词
5. 读取会话历史消息与文件上下文
6. 调用 Hermes
7. 流式返回文本、工具事件与文件块
8. 保存用户消息和助手消息
9. 更新会话标题、消息数、最后消息时间

前台请求不传：

- `agentInstanceId`
- `model`
- `baseUrl`
- `apiKey`
- `systemPrompt`

这些配置全部由后台 Agent 实例和后端运行时上下文决定。

## 12. 前端页面设计

### 12.1 路由建议

`web-frontend` 新增页面：

- `/workspace`
- 页面名称：文档助手

### 12.2 页面结构

建议采用三栏或两栏响应式结构：

- 左侧：会话列表
- 中间：消息流与输入区
- 右侧：当前会话文件列表

移动端：

- 会话列表与文件列表折叠为抽屉或标签页
- 输入区固定在底部
- 下载块保持紧凑展示

### 12.3 关键组件

建议目录：

```text
web-frontend/src/pages/workspace/
├── WorkspacePage.tsx
├── workspace-types.ts
├── workspace-stream.ts
├── components/
│   ├── ConversationList.tsx
│   ├── MessageList.tsx
│   ├── MessageComposer.tsx
│   ├── FilePanel.tsx
│   ├── FileUploadDropzone.tsx
│   └── FileDownloadBlock.tsx
```

### 12.4 下载块显示

前台下载块可以参考后台已经验证过的轻量按钮式设计，但需要适配业务端视觉：

- 图标靠左
- 文件名与文件信息紧凑排列
- 按钮整体不要过宽
- 长文件名省略显示
- 点击整个块即可下载
- 下载失败时显示明确错误提示

## 13. 默认 Agent 选择策略

第一期不把 Agent 选择暴露给普通用户。后端负责选择可用于前台的默认 Agent。

Agent 实例表需要新增前台场景控制字段：

- `web_enabled`：是否允许前台使用
- `web_default`：是否作为前台默认实例
- `sort_order`：多个可用实例时的排序兜底

前台发送消息时，前端不传 `agentInstanceId`，后端按以下条件选择：

1. `enabled = true`
2. `web_enabled = true`
3. 优先选择 `web_default = true`
4. 多个默认实例同时存在时，按 `sort_order`、`id` 稳定排序取第一个
5. 没有默认实例但存在可用实例时，可以按 `sort_order`、`id` 兜底取第一个
6. 如果没有可用实例，返回明确错误：“当前文档助手暂不可用，请稍后再试”

后台 Agent 管理页需要支持配置 `web_enabled` 和 `web_default`。建议后端保证同一时间最多只有一个前台默认实例，避免默认选择不稳定。

第一期不通过系统配置保存默认 `agentInstanceId`，避免默认 Agent 能力被隐藏在实例管理页之外。

### 13.1 模型选择策略

第一期不向普通用户暴露模型选择。

模型由后端从默认 Agent 实例中读取：

- 优先使用 Agent 实例配置的默认模型
- 如果默认模型为空，则返回配置错误，提示管理员补充默认模型
- 前台请求不传模型 ID
- 前台页面不展示模型选择器

这样可以让用户端体验保持简单，也避免普通用户绕过后台对模型、费用和能力边界的控制。

## 14. 安全设计

### 14.1 用户隔离

- 前台所有会话固定按当前用户过滤
- 文件上传、下载、消息详情必须校验会话归属
- 不能只凭 `conversationId` 或 `filename` 直接访问资源

### 14.2 路径安全

- 禁止 `../`
- 禁止绝对路径作为下载参数
- 禁止 Windows 盘符路径
- 后端必须使用真实路径归一化后校验仍在会话工作路径内
- 文件名展示值与存储路径分离

### 14.3 Hermes 凭据安全

- 前台永远不接触 Hermes URL 和 API Key
- API Key 只在后端解密后用于调用 Hermes
- 日志中不得打印完整 API Key

### 14.4 文件类型与大小

第一期建议限制：

- 单文件大小上限可配置，例如 50MB
- 允许的扩展名可配置
- 上传失败需要返回用户可理解的错误

## 15. 与后台调试台的区别

| 项目 | 后台 Agent 调试台 | 前台 Agent 工作台 |
|------|------------------|------------------|
| 使用者 | 管理员 | 普通前台用户 |
| API 前缀 | `/api/admin/**` | `/api/v1/**` |
| 登录态 | admin JWT | web JWT |
| Agent 选择 | 管理员可选择实例 | 后端选择默认前台实例 |
| Hermes 配置 | 后台可见脱敏信息 | 前台不可见 |
| 工作路径 | 调试会话路径 | 用户会话独立路径 |
| 文件路径 | 便于调试 | 强制标准化相对路径 |
| 权限模型 | admin RBAC | web 登录校验 |
| 目标 | 运维与验证 | 用户完成文档任务 |

## 16. 实施顺序

建议按以下顺序推进：

1. 确认前台 Agent 工作台设计文档
2. 后端补齐 web Agent 会话、消息、文件数据模型
3. 明确默认前台 Agent 实例选择策略
4. 实现工作路径生成与安全相对路径工具
5. 实现前台文件上传、列表、下载接口
6. 实现动态系统提示词渲染
7. 实现前台流式对话接口
8. 用户手动运行 `web-frontend` 的 `npm run generate:api`
9. 新增 `web-frontend` 工作台页面
10. 接入会话列表、文件上传、消息流与下载块
11. 后端编译与前端构建验证
12. 联调 Hermes 文件读写与生成文件下载

## 17. 验收标准

第一期完成后，应满足：

- 用户可以在前台创建会话并刷新后恢复
- 用户可以上传文件并在当前会话看到文件列表
- Hermes 请求中的文件路径为当前工作路径相对路径
- Agent 可以基于上传文件生成回复
- Agent 生成文件能渲染为下载块
- 点击下载块能下载文件
- 其他用户无法访问该会话文件
- 前台不暴露 Hermes API Key
- `web-frontend` 不调用 `/api/admin/**`
- 后台调试台功能不受影响

## 18. 当前决策总结

- 下一阶段优先推进前台用户侧 Agent 工作台 MVP
- 后台继续负责 Agent 实例配置，前台只消费默认可用实例
- 前台接口全部走 `/api/v1/**`
- 会话工作路径由后端生成并持久化
- Hermes 文件名统一使用会话工作路径下的相对路径
- 动态系统提示词由后端基于用户、会话、工作路径和上传文件渲染
- 上传文件与生成文件统一进入会话文件记录
- 下载块由后端标准化结构驱动，前端不再从自然语言猜测文件链接
- 第一阶段以完整闭环为目标，不做多 Agent 选择、计费、协作与复杂任务队列
