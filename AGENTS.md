# AGENTS.md

注意：不管你是什么agent，可能由于你所在的主机的原因，需要强制使用UTF-8来读取任何文件！

本文件为项目根目录级别的开发指导，描述整个仓库的目录职责、前后端协作方式，以及跨模块统一规范。

更细节的实现约定，请继续阅读：

- `spring-backend/AGENTS.md`
- `admin-frontend/AGENTS.md`

## 仓库结构

当前仓库是一个**单仓库（monorepo）**，已包含后台前端与统一后端，后端内部已经演进为“admin + web + common + infra”的单体架构。

```text
doc-pilot/
├── spring-backend/     # 单体 Spring Boot 后端（同时承载 admin 与 web API）
├── admin-frontend/     # React 后台管理端
├── web-frontend/       # React 业务前端
├── docs/               # 项目文档与设计文档
├── AGENTS.md           # 仓库级开发指导
└── README.md
```

说明：

- `admin-frontend/` 与 `web-frontend/` 是两个独立前端工程，职责必须分开
- 不要把业务端页面塞进 `admin-frontend`
- 不要把后台管理页面塞进 `web-frontend`

## 各目录职责

### `spring-backend/`

这是当前唯一的后端工程，但它已经不是“只服务后台”的后端，而是一个**单应用、多边界**的 Spring Boot 后端。

当前后端根包结构为：

```text
spring-backend/src/main/java/com/docpilot/
├── BackendApplication.java
├── admin/
├── common/
├── infra/
└── web/
```

各目录职责如下：

- `com.docpilot.admin`
  - 后台管理端业务代码
  - API 前缀为 `/api/admin/**`
  - 负责管理员、RBAC、菜单、权限、日志、监控、系统配置等

- `com.docpilot.web`
  - 业务端接口代码
  - API 前缀为 `/api/v1/**`
  - 公开接口前缀为 `/api/v1/public/**`
  - 当前仅完成最小初始化骨架，后续业务端开发从这里展开

- `com.docpilot.common`
  - 真正跨 admin/web 共享的协议与异常
  - 当前主要放 `R`、`ResultCode`、`BusinessException`、`PageResult`

- `com.docpilot.infra`
  - 基础设施与跨边界技术约定
  - 当前如安全路径常量 `SecurityPathConstants`

关键边界规则：

- `admin` 可以依赖 `common`、`infra`
- `web` 可以依赖 `common`、`infra`
- `admin` 不应依赖 `web`
- `web` 不应依赖 `admin`
- `common` 不放 admin 专属对象

如果未来出现真正需要被 admin/web 共享的核心业务对象，例如“订单”“平台用户”“文章”，建议新增 `domain/` 包，而不是塞进 `common/`。

### `admin-frontend/`

这是后台管理端前端，**只服务 admin 后台**。

职责：

- 展示后台管理页面
- 调用 `/api/admin/**` 接口
- 使用 Orval 生成的前端 API 客户端

当前重要约定：

- 所有受保护路由统一注册在 `src/routes.tsx`
- 开发者模式菜单与路由注册共享同一数据源
- 前端必须优先使用生成代码，不手写重复 API 文件

不要做的事：

- 不要把业务端页面直接塞进 `admin-frontend`
- 不要让业务端复用后台菜单树、后台登录态、后台权限模型

### `web-frontend/`

这是业务前端，**只服务面向外部用户的页面与业务流程**。

职责：

- 展示业务端页面
- 调用 `/api/v1/**` 与 `/api/v1/public/**` 接口
- 使用独立的 Orval 配置生成业务端 API 客户端

当前重要约定：

- 独立目录，不复用 `admin-frontend` 的登录态、菜单、权限模型
- 开发服务器端口为 `7001`
- Vite 已代理 `/api` 到 `http://localhost:8080`
- 已配置独立的 `npm run generate:api`
- 默认从 `/api-docs/web` 生成业务端接口代码
- 自定义请求实例位于 `web-frontend/src/api/custom-instance.ts`

不要做的事：

- 不要直接调用 `/api/admin/**`
- 不要复用后台的 `auth store`、菜单树、开发者模式逻辑
- 不要把业务端生成代码输出到 `admin-frontend/src/api/generated`

### `docs/`

项目文档统一放在这里。

规范：

- 新增文档前先阅读 `docs/README.md`
- 按既有命名规则新增
- 更新文档时优先同步索引

## 当前整体架构观念

### 1. 后端是统一应用，但有明确业务边界

当前不是两个后端，也不是微服务，而是一个 Spring Boot 应用内同时承载两类接口：

- admin 后台接口：`/api/admin/**`
- web 业务接口：`/api/v1/**`

这样做的目标是：

- 保持部署简单
- 让 admin 与 web 共用数据库、Redis、基础设施
- 同时在代码层明确隔离边界，避免业务端和后台端继续混在一个包里

### 2. 安全链按路径拆分，不再“全站一条链”

当前安全链路已明确区分：

- admin 链：只处理 `/api/admin/**`
- web 链：只处理 `/api/v1/**`
- public 链：处理 Swagger、健康检查、公开接口等

因此后续开发时要遵守：

- admin 的 JWT/RBAC 逻辑只能处理 admin 请求
- web 业务端不能再被 admin 权限过滤器误拦截
- 新增公开路径时，应走统一安全路径常量，不要在多处复制白名单

### 3. common 只放“通用协议”，不放“共享业务”

当前 `common` 的定位已经明确：

- 可以放：`R`、错误码、分页响应、业务异常
- 不可以放：admin 菜单树、RBAC 模型、后台登录返回结构、后台日志实体
- 也不应该放未来的核心业务实体

一句话：

- `common` 解决“技术共性”
- `domain` 解决“业务共享”

## API 命名空间规范

这是整个仓库当前必须遵守的接口边界：

- `/api/admin/**`
  - 后台管理接口
  - 由 `admin-frontend` 消费

- `/api/v1/**`
  - 业务端登录后接口
  - 由未来业务前端消费

- `/api/v1/public/**`
  - 业务端公开接口
  - 例如业务端健康检查、公开配置、公开内容

### 重要提醒

- 不要给业务端接口继续挂 `/api/admin/**`
- 不要让业务端复用 admin 登录返回结构
- 不要让 web 端接口继续往 `com.docpilot.admin.controller` 里塞

## 前后端协作开发流程

### 核心流程：后端先行，API 生成驱动前端

1. **后端开发接口** — 编写 Controller/Service/VO/DTO，确保所有字段标注 `@Schema` 注解
2. **后端编译验证** — `mvn compile` 确认无误
3. **用户生成前端 API** — 等待用户运行 `npm run generate:api`（orval 从 OpenAPI spec 生成），**不要自行运行此命令**
4. **前端对接** — 使用 `src/api/generated/` 中的函数和类型，直接调用

### 前端 API 调用规范

- **必须使用 generated endpoint 函数**，不手写 API 文件
- generated 代码使用工厂模式：`const rolesApi = getRoles()` 然后 `rolesApi.listRoles(params)`
- 返回类型是 `R<T>` 包装：`{code, message, data}`，用 `res.code === 200 && res.data` 判断
- generated 类型所有字段都是 optional（`?`），使用时注意 `?? fallback` 或 `!` 断言
- 自定义 axios 实例在 `src/api/custom-instance.ts`，已配置 token 注入和 401 自动退出

### 后端接口开发要求

- Controller/DTO/VO 字段完整标注 `@Schema`
- `admin` 后台 Controller 方法必须添加稳定的 `operationId`，`web` 业务端按需添加
- admin 与 web 的接口按边界归类
- **仅允许 GET 和 POST 两种 HTTP 方法**，禁止 PUT / PATCH / DELETE
- **严禁使用路径参数（`@PathVariable`）**，所有参数通过 `@RequestParam`（GET）或 `@RequestBody`（POST）传递
- 详细规范见 `spring-backend/AGENTS.md` 中的"Controller 接口开发规范"章节

### 后端 OpenAPI 注解要点

- Controller 类必须有 `@Tag(name = "英文tag名", description = "...")`
- 所有 DTO/VO 字段必须有 `@Schema(description = "...")`
- **内部类命名必须唯一**：不同 VO 中的内部类不能同名（如 `GroupSection`/`Summary`），否则 orval 会合并它们导致类型丢失。命名规范：`{父类前缀}{内部类名}`（如 `UserPermGroupSection`）
- 确保 `application.yml` 配置 `springdoc.default-produces-media-type: application/json`，否则 orval 会生成 Blob 返回类型
- **admin 后台的 Controller 方法必须添加 `operationId`**：`@Operation(operationId = "listUsers", summary = "...")`，否则 orval 会用数字后缀区分同名方法（如 `getDetail2`、`list1`），命名规范：`{动词}{资源}`（如 `listRoles`、`getUserDetail`、`syncRolePermissions`）

### 前端 API 生成规则

当前 admin 前端仍遵循：

- 不手写重复 API 文件
- 优先使用 Orval 生成代码
- 用户负责执行 `npm run generate:api`
- **不要自行运行该命令，除非用户明确要求**

如果未来新增 `web-frontend`，也应遵循同样原则：
- admin 前端使用自己的生成配置
- web 前端使用自己的生成配置
- admin 前端只消费 admin API
- web 前端只消费 web API

## admin 端保留观念

虽然整体架构已经升级，但 admin 端原有开发观念仍然保留，并继续作为强约束：

- 严格 MVC 分层
- Controller 不写业务逻辑
- Service 承担事务与业务处理
- Mapper 只做数据访问
- DTO/VO 均完整标注 OpenAPI 注解
- 后台实体继续继承 `BaseEntity`
- 后台表继续使用 `admin_` 前缀
- 后台 CUD Service 方法继续标注 `@OperationLog`
- `SecurityUtils` 仍是后台获取当前用户的统一入口

这些 admin 细则以 `spring-backend/AGENTS.md` 为准。

## 前端约定

### admin 前端路由注册

`admin-frontend` 当前仍坚持单一数据源：

- 所有受保护页面定义在 `src/routes.tsx`
- 新增后台页面先加页面组件，再加一条路由
- 开发者模式菜单与路由注册共用同一份路由配置

### admin 前端登录与 API 调用

admin 前端调用规范保持不变：

- 必须使用 generated endpoint 函数
- 返回值仍按 `R<T>` 判断
- generated 类型字段通常是 optional，使用时注意空值处理
- `src/api/custom-instance.ts` 已配置 token 注入与 401 刷新逻辑

### web 前端开发约定

`web-frontend` 当前是独立 Vite + React + TypeScript + Tailwind 工程，和后台前端并列存在。

当前规则：

- 业务端 API 只从 `http://localhost:8080/api-docs/web` 生成
- 生成命令为 `npm run generate:api`
- 生成代码建议输出到 `web-frontend/src/api/generated/`
- 请求实例统一走 `web-frontend/src/api/custom-instance.ts`
- 本地开发端口固定为 `7001`
- `/api` 代理到后端 `8080`

业务前端与后台前端的职责分离必须保持：

- `admin-frontend` 负责后台
- `web-frontend` 负责业务端
- 两边的 API 生成配置、状态管理、登录逻辑、页面结构都应分别维护



## 关于权限数据、菜单数据变更是否需要数据库迁移的说明

权限变更：如新增了端口，需要同步到鉴权体系的数据库表中，此时**千万不要**进行数据库迁移增加数据，而是要前往`spring-backend`目录下，运行`python script/sync_permissions_from_openapi.py`脚本，该脚本会在后端启动的情况下自动从openapi文档中同步接口权限数据。该操作请务必让开发人员手动操作！

菜单新增：新增到路由以后，可以由超级管理员的开发者模式直接看到，但是普通用户还不能参与分配该菜单权限，就需要开发人员手动的前往admin后台管理页面->菜单管理中手动添加新的菜单项，并选好依附的父菜单。



## 数据与迁移规范

### Flyway

所有表结构变更必须通过 Flyway：

- 路径：`spring-backend/src/main/resources/db/migration/`
- 命名格式：`V{版本}__{描述}.sql`

当前规则：

- 后台表继续使用 `admin_*`
- 业务端新表不要继续复用 `admin_*`

### 逻辑删除

当前 admin 体系继续使用：

- `is_deleted`
- `@TableLogic`
- MyBatis-Plus 自动过滤

但这不意味着未来所有 web 业务表都必须复用这套父类。是否共享，要看业务建模本身。

## 文档规范

所有项目文档统一放在 `docs/` 下，命名规则保持不变：

| 前缀 | 用途 | 示例 |
|------|------|------|
| `SYSTEM_` | 系统功能总结 | `SYSTEM_RBAC_SUMMARY.md` |
| `UPDATE_` | 功能升级规划 | `UPDATE_NOTICE_AUTH_UPGRADE.md` |
| `DESIGN_` | 架构/技术方案 | `DESIGN_DATABASE_SCHEMA.md` |
| `GUIDE_` | 操作指南/部署 | `GUIDE_DEPLOYMENT.md` |
| `API_` | 接口文档 | `API_AUTH_ENDPOINTS.md` |
| `TROUBLESHOOT_` | 故障排查 | `TROUBLESHOOT_JWT_TOKEN_ISSUES.md` |

新增文档流程：

1. 判断类型并选择前缀
2. 检查 `docs/README.md`
3. 新建文档
4. 更新索引

## Git 提交规范

### 自动提交原则

- 每完成一个独立修改，必须立即提交
- 每个 commit 只做一件事
- 提交前尽量完成测试、编译或实际启动验证
- 多 agent 并行时，只提交自己本次修改涉及的文件

### Conventional Commits

| 类型 | 说明 | 示例 |
|------|------|------|
| `feat` | 新功能 | `feat: 初始化web后端基础骨架` |
| `fix` | Bug 修复 | `fix: 修正web公开接口误入admin鉴权链` |
| `refactor` | 重构 | `refactor: 抽取公共响应协议到common` |
| `docs` | 文档更新 | `docs: 更新仓库级架构说明` |
| `test` | 测试相关 | `test: 增加web健康检查验证` |
| `chore` | 配置/依赖/构建 | `chore: 调整运行配置指向根启动类` |

### Commit Message 格式

```text
<type>: <简短描述>
```

要求：

- 描述使用中文
- 不加句号
- 边界清晰、主题单一
