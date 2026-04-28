# Admin 后端接口请求方法与参数传递规范批量整改方案

> 创建日期：2026-04-28
> 最后更新：2026-04-28
> 影响范围：`spring-backend/src/main/java/com/docpilot/admin/**`、`admin-frontend/src/api/generated/**`、`admin-frontend/src/**`

## 目标与范围

本次整改只针对 **admin 后端接口**，目标是把 `com.docpilot.admin.controller` 下的旧接口逐步收敛到统一规范：

- 只允许 `GET` 和 `POST`
- 禁止 `PUT`、`PATCH`、`DELETE`
- 禁止 `@PathVariable`
- 禁止 `/{id}`、`/{id}/xxx` 这类路径参数写法
- 只允许两种传参方式：
  - `GET + @RequestParam`
  - `POST + @RequestBody` 或 `POST + @RequestParam`

说明：

- 本次 **不处理** `web` 端接口，不修改 `/api/v1/**`
- 本次后端改动只落在 `spring-backend` 的 `admin` 边界
- `admin-frontend` 的修改仅属于 **被动对齐 generated API 与调用方式**

## 统一整改规则

### 1. 路径与方法规范

统一按下面规则改：

| 场景 | 旧写法 | 新写法 |
|------|--------|--------|
| 详情查询 | `GET /roles/{id}` | `GET /roles/detail?id=1` |
| 更新 | `PUT /roles/{id}` | `POST /roles/update` |
| 单条删除 | `DELETE /roles/{id}` | `POST /roles/delete?id=1` 或 `POST /roles/delete` + body |
| 批量删除 | `DELETE /roles` | `POST /roles/batch-delete` |
| 状态变更 | `PATCH /front-users/{id}/status` | `POST /front-users/update-status` |
| 子资源查询 | `GET /users/{id}/menus` | `GET /users/menu-overview?userId=1` |
| 动作型接口 | `POST /tasks/{taskName}/run` | `POST /tasks/run` |

### 2. “路径末尾参数”的定义

本文里的“路径末尾参数”统一指 **query string**，例如：

- `/api/admin/roles/detail?id=1`
- `/api/admin/tasks/log-detail?id=12`
- `/api/admin/tasks/run?taskName=dailyCleanup`

它不是 `/{id}` 这种路径变量。

### 3. 参数设计约定

- 查询类接口优先使用 `GET + @RequestParam`
- 写入类、更新类、状态变更类优先使用 `POST + @RequestBody`
- 如果更新/删除动作只有一个简单主键参数，也允许 `POST + @RequestParam`
- 原先通过路径变量传入的 `id`、`taskName`、`overrideId` 等参数，需要迁移到 DTO 或 query 参数

### 4. OpenAPI 与 generated API 约定

- `admin` Controller 方法继续保持稳定 `operationId`
- DTO / VO 字段继续补齐 `@Schema`
- 后端变更完成后，必须等待用户手动执行 `npm run generate:api`
- Agent 不自行执行 `npm run generate:api`，只在用户执行完成后继续对齐前端

## 当前受影响模块与推荐执行顺序

推荐按照“先高频核心模块，再边缘模块；每轮只修一个模块”的节奏推进。

| 顺序 | 模块 | 主要文件 | 主要整改点 |
|------|------|----------|------------|
| 1 | 角色模块 | `RoleController` | 详情、更新、单删、批删、角色权限、角色菜单 |
| 2 | 管理员模块 | `AdminUserController` | 详情、更新、单删、批删 |
| 3 | 管理员权限模块 | `AdminUserPermissionController` | 用户角色、菜单概览、权限概览、权限覆盖项增删改 |
| 4 | 菜单模块 | `MenuController` | 详情、更新、删除、排序 |
| 5 | 权限模块 | `PermissionController` | 详情 |
| 6 | 前台用户模块 | `FrontUserController` | 详情、OAuth 绑定、更新、状态修改、密码重置、单删、批删 |
| 7 | 通知公告模块 | `NoticeController` | 详情、更新、删除、发布、撤回、置顶 |
| 8 | 文件中心模块 | `FileController` | 详情、回收、恢复、永久删除、清空回收站 |
| 9 | 任务调度模块 | `TaskController` | 配置更新、手动执行、日志详情 |
| 10 | 系统配置模块 | `SystemConfigController` | `PUT` 改 `POST` |
| 11 | 在线用户模块 | `OnlineUserController` | 强制下线 |
| 12 | 日志查询模块 | `ApiLogController`、`LoginLogController`、`OperationLogController`、`ErrorLogController` | 详情查询路径变量改 query 参数 |

当前扫描结果中，`AuthController`、`HealthController`、`StatisticsController`、`SystemController`、`Credit*Controller`、`Agent*Controller` 暂未发现本轮要处理的同类问题，可先不纳入此次批量整改。

## 单模块标准执行流程

下面流程是本次整改的 **固定执行模板**。后续每个模块都按同一节奏执行，不要把多个模块混在一个提交里。

### 第 1 步：Agent 只修当前模块的 admin 后端代码

Agent 先只修改当前模块对应的 `spring-backend` 代码，包括：

- Controller 的 HTTP 方法替换
- 路径参数迁移为 `@RequestParam` 或 `@RequestBody`
- 必要时补 DTO 字段承接 `id`
- 必要时调整 Service / VO / OpenAPI 注解
- 执行至少一次 `mvn compile` 验证

这一轮只允许动当前模块，不要顺手修别的模块。

### 第 2 步：提交后端整改 commit

后端编译通过后，立即单独提交一次：

```text
refactor: 规范{模块名}模块admin接口方法与参数传递
```

示例：

```text
refactor: 规范角色模块admin接口方法与参数传递
```

如果本轮除了规范化还顺手修了真实行为 bug，也可以改成 `fix`，但仍然只允许提交当前模块的后端变更。

### 第 3 步：提醒用户手动执行 `npm run generate:api`

后端 commit 完成后，Agent 需要明确提醒用户：

1. 进入 `admin-frontend/`
2. 手动执行 `npm run generate:api`
3. 执行完成后回复 Agent “已生成”

注意：

- 这个命令由用户手动执行
- Agent 不主动执行该命令

### 第 4 步：用户告知“已生成”后，单独提交 generated API

用户完成生成并告知 Agent 后，Agent 先只检查 `admin-frontend/src/api/generated/` 等生成产物差异，然后单独提交一次：

```text
chore: 更新{模块名}模块生成接口代码
```

示例：

```text
chore: 更新角色模块生成接口代码
```

这一笔 commit 只放生成代码，不夹带业务页面修改。

### 第 5 步：Agent 对齐 admin 前端调用方式

generated API 变动提交后，Agent 再继续对齐 `admin-frontend` 中当前模块的页面、hooks、表单和调用参数，重点处理：

- 函数名变化
- 入参从路径变量改为 query/body 后的调用变化
- DTO 字段新增 `id` 后的表单提交变化
- 返回类型受 OpenAPI 影响后的判空和字段访问变化

对齐完成后，单独提交一次：

```text
fix: 对齐{模块名}模块前端接口调用
```

示例：

```text
fix: 对齐角色模块前端接口调用
```

原则上每个模块拆成 3 个 commit：

1. 后端接口整改
2. generated API 更新
3. 前端调用对齐

如果某一轮前端检查后 **确实没有业务页面改动**，可以不强行造空 commit，但要在交接信息里明确说明“本模块无前端对齐差异”。

### 第 6 步：提醒用户验证当前模块接口

前端对齐提交完成后，Agent 需要告诉用户：

- 请优先验证当前模块页面和接口是否正常
- 请重点验证本轮变更过的详情、更新、删除、状态切换、子资源查询等入口

推荐提示语：

```text
请先检查{模块名}模块相关页面和接口是否正常；如果没有问题，我再继续下一模块，并提醒你执行权限同步脚本。
```

### 第 7 步：模块验证无误后，提醒用户手动执行权限同步脚本

如果用户确认当前模块接口无问题，再提醒用户手动执行：

```bash
cd spring-backend
python script/sync_permissions_from_openapi.py
```

注意：

- 该脚本需要在后端启动的情况下执行
- 该操作必须由开发人员手动完成
- **不要** 用数据库迁移脚本去补权限数据

### 第 8 步：完成当前模块后，再进入下一个模块

只有当下面四件事都完成后，才进入下一模块：

1. 当前模块后端整改 commit 已完成
2. 当前模块 generated API commit 已完成
3. 当前模块前端对齐 commit 已完成
4. 当前模块已由用户验证，并已提醒执行 sync 脚本

## 推荐模块推进顺序

建议严格按下面顺序推进，避免多个高耦合模块一起改动导致前端回归面过大：

1. 角色模块
2. 管理员模块
3. 管理员权限模块
4. 菜单模块
5. 权限模块
6. 前台用户模块
7. 通知公告模块
8. 文件中心模块
9. 任务调度模块
10. 系统配置模块
11. 在线用户模块
12. 日志查询模块

说明：

- `角色模块` 先做，是因为它通常会最早暴露出列表、详情、菜单、权限这类典型接口整改模式
- `管理员模块` 和 `管理员权限模块` 放前面，便于尽早打通“用户详情 + 权限配置”的完整链路
- `日志查询模块` 放最后，因为主要是查询接口，业务风险相对最低

## 模块整改时的接口命名建议

为了让整改后的路径统一、可读，建议优先采用下面这套命名：

- 详情：`/detail`
- 更新：`/update`
- 单删：`/delete`
- 批删：`/batch-delete`
- 状态修改：`/update-status`
- 密码重置：`/reset-password`
- 排序更新：`/sort` 或 `/update-sort`
- 权限更新：`/update-permissions`
- 菜单更新：`/update-menus`
- 发布：`/publish`
- 撤回：`/withdraw`
- 置顶切换：`/toggle-top`
- 手动执行：`/run`

是否把简单主键参数放在 query 还是 body，可按下面原则决定：

- `GET` 一律 query 参数
- `POST` 的单主键简单动作，可用 query 参数
- `POST` 的复合写入动作，优先 DTO body

## 提交信息模板

每个模块默认使用下面 3 条提交模板：

| 阶段 | 提交类型 | 模板 |
|------|----------|------|
| 后端整改 | `refactor` | `refactor: 规范{模块名}模块admin接口方法与参数传递` |
| API 生成 | `chore` | `chore: 更新{模块名}模块生成接口代码` |
| 前端对齐 | `fix` | `fix: 对齐{模块名}模块前端接口调用` |

示例：

```text
refactor: 规范角色模块admin接口方法与参数传递
chore: 更新角色模块生成接口代码
fix: 对齐角色模块前端接口调用
```

## 最终执行边界

本轮方案的执行边界再强调一次：

- 只整改 `admin` 后端接口
- 只按模块串行推进，不并行混修
- 每个模块先后端、再 generated、再前端
- 每个模块完成后先让用户验证，再提醒手动执行 sync
- 在用户没有确认当前模块无问题前，不进入下一个模块

