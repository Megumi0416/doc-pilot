# AGENTS.md

本文件为后端开发 Agent 提供项目级指导。当前后端已经不再是“纯 admin 工程”，而是一个**单体 Spring Boot 应用**，在同一个进程内同时承载：

- `admin` 后台管理端接口
- `web` 业务端接口
- `domain` 跨端共享的核心业务模型
- `common` 公共协议与异常
- `infra` 基础设施与安全路径约定

## 构建与运行

```bash
# 构建（跳过测试）
mvn clean package -DskipTests

# 编译
mvn compile

# 运行
mvn spring-boot:run

# 指定 profile 运行
mvn spring-boot:run -Dspring-boot.run.profiles=dev

# 运行单个测试类
mvn test -Dtest=类名

# 运行所有测试
mvn test
```

说明：

- 如果命令行环境没有配置 `mvn`，可使用 IDEA 中已配置的 Maven 运行。
- 所有结构性修改完成后，至少要做一次编译或实际启动验证。

## 当前架构总览

### 单体应用，不是微服务

当前后端采用**单模块单应用**结构：

```text
src/main/java/com/docpilot/
├── BackendApplication.java
├── admin/
├── common/
├── domain/
├── infra/
└── web/
```

核心原则：

- `BackendApplication` 是唯一的真实根启动类，负责扫描整个 `com.docpilot`
- `admin` 和 `web` 是两个业务边界，不是两个独立服务
- `domain` 放被 admin/web 同时使用的核心业务模型（实体 + Mapper）
- `common` 只放真正通用的协议与异常
- `infra` 放基础设施，不放业务模型

### 依赖方向

推荐依赖方向必须保持如下：

- `admin -> domain / common / infra`
- `web -> domain / common / infra`
- `domain -> common`（仅继承 `BaseEntity` 等基类）
- `common` 不依赖 `admin`、`web`、`domain`
- `infra` 不依赖具体业务模块

禁止：

- `web` 依赖 `admin`
- `admin` 依赖 `web`
- `domain` 依赖 `admin` 或 `web`
- 将后台专属 DTO/VO/权限模型抽到 `common` 或 `domain`

如果未来出现”订单””文章”等真正被 `admin` 和 `web` 同时使用的核心业务模型，**放入 `domain/` 包**（已有 `domain/user/` 和 `domain/credit/` 作为范例），不要塞进 `common/`。

## 目录说明

### 根包：`com.docpilot`

#### `BackendApplication`

- 作用：根启动类，统一扫描 `admin`、`web`、`common`、`infra`
- 规范：后续新增新边界包时，应优先放在 `com.docpilot` 根下，确保 Spring 可自动扫描

#### `admin/`

- 作用：后台管理端全部业务代码
- API 前缀：`/api/admin/**`
- 面向对象：后台管理员、RBAC、菜单、权限、日志、监控、系统配置、文件中心、任务调度等

#### `web/`

- 作用：业务端接口与业务端模型
- API 前缀：`/api/v1/**`
- 公开接口前缀：`/api/v1/public/**`
- 当前状态：仅初始化了最小骨架与健康检查接口，后续业务端开发从这里展开

#### `common/`

- 作用：真正跨端共享的协议、异常与少量无状态通用工具
- 当前已放入：
  - `R`
  - `ResultCode`
  - `BusinessException`
  - `PageResult`
  - `BaseEntity`
  - `common/captcha/CaptchaUtil`
  - `common/redis/RedisKeys`
  - `common/util/IpUtils`

规范：

- 只放“跨 admin/web 都成立”的类
- 允许放跨端共享的技术基类、基础设施常量与无状态工具（如 `BaseEntity`、`RedisKeys`、验证码生成/校验）
- 不放 admin 专属实体、菜单树、RBAC、登录返回结构
- 不放未来业务核心实体

#### `infra/`

- 作用：基础设施与跨边界技术约定
- 当前已放入：
  - `infra/config/AsyncConfig`
  - `infra/config/CorsConfig`
  - `infra/config/JacksonConfig`
  - `infra/config/MinIOConfig`
  - `infra/config/MyBatisPlusConfig`
  - `infra/config/OpenApiConfig`
  - `infra/config/PasswordEncoderConfig`
  - `infra/config/RedisConfig`
  - `infra/security/FilterRegistrationConfig`
  - `infra/security/SecurityConfig`
  - `infra/security/SecurityPathConstants`
  - `infra/storage/minio/MinioObjectPathHelper`
  - `infra/storage/minio/MinioObjectUrlService`

规范：

- 放安全路径常量、通用技术配置、基础设施适配层
- 不放业务判断
- 不放 admin/web 的 Controller、DTO、VO、Entity

## admin 包结构

`admin` 目录保留原有后台开发观念，仍按严格 MVC 分层执行：

```text
admin/
├── annotation/
├── aspect/
├── common/
├── config/
├── controller/
├── handler/
├── mapper/
├── model/
│   ├── dto/
│   ├── entity/
│   ├── enums/
│   └── vo/
├── security/
├── service/
│   └── impl/
└── util/
```

### `admin/annotation`

- 放后台专用注解
- 当前典型：`@OperationLog`

### `admin/aspect`

- 放后台 AOP 切面
- 当前典型：
  - `ApiLogAspect`
  - `OperationLogAspect`

规范：

- 只处理后台横切逻辑
- 切点必须显式限制在 `com.docpilot.admin..*` 或 `/api/admin/**` 对应范围内，禁止无边界拦截所有 `@RestController`
- 不写核心业务逻辑

### `admin/common`

- 放**仍然属于 admin 专属**的公共内容
- 当前状态：暂无必须保留在此目录中的公共基类，后续仅在确属 admin 专属时再新增

### `admin/config`

- 放后台相关配置类
- 当前典型：
  - `DynamicTaskScheduler`

规范：

- 配置类只处理配置装配，不写业务逻辑
- 若配置明显只服务 admin，可继续放在这里
- 若未来出现真正跨端共享配置，可考虑迁往 `infra/`

### `admin/controller`

- 放后台 REST 接口
- 统一前缀：`/api/admin/*`

规范：

- 只负责：接收参数、调用 service、返回 `R<T>`
- 禁止写业务逻辑
- 禁止直接操作数据库
- 禁止在 Controller 手动 `try-catch`

### `admin/handler`

- 放后台异常处理器
- 当前典型：`GlobalExceptionHandler`

说明：

- 当前异常处理器仍依赖 `AdminErrorLog` 和 `LogWriteService`
- 如果保留统一异常响应映射给全站复用，admin 专属副作用（如 `admin_error_log` 入库）必须按 controller 包或请求路径限制在 admin 范围内
- 因此它仍是 admin 专属，不属于 `common`

### `admin/mapper`

- 放 MyBatis-Plus `BaseMapper`
- 只负责数据访问

规范：

- 不写业务逻辑
- 对复杂 SQL，优先放 XML

### `admin/model/entity`

- 放后台数据库实体
- 主要对应 `admin_*` 表

规范：

- 所有后台实体继续继承 `com.docpilot.common.BaseEntity`
- 所有后台自有数据库表名必须统一使用 `admin_` 前缀
- 所有后台自有模型类命名统一使用 `Admin` 前缀，与 `admin_` 表前缀保持一致
- 软删除通过 `is_deleted` + `@TableLogic`

### `admin/model/dto`

- 放后台请求 DTO

规范：

- 字段完整标注 `@Schema`
- 仅承载请求参数，不承载业务逻辑

### `admin/model/vo`

- 放后台响应对象

规范：

- 字段完整标注 `@Schema`
- VO 面向前端展示，不直接暴露内部实体

### `admin/model/enums`

- 放后台枚举
- 当前典型：`OperationType`

### `admin/security`

- 放后台认证与授权逻辑
- 当前典型：
  - `JwtAuthenticationFilter`
  - `PermissionAuthorizationFilter`
  - `JwtTokenProvider`

说明：

- 当前这些类仍按 admin 登录体系工作
- 不要直接拿去给 web 复用
- web 未来应有自己的认证链路或在 infra 上重新抽象

### `admin/service` 与 `admin/service/impl`

- 放后台业务逻辑接口与实现

规范：

- 所有业务逻辑必须在 service 层
- 事务在 service 层处理
- Controller 只能调 service，不能碰 mapper

### `admin/util`

- 放纯工具类
- 当前典型：
  - `SecurityUtils`

规范：

- 只放无状态工具
- 如工具已具备跨 admin/web 复用价值或属于存储/网络/序列化等基础设施，应优先迁往 `common` 或 `infra`
- 禁止直接操作数据库

## domain 包结构

`domain` 放被 `admin` 和 `web` 同时使用的核心业务模型。每个业务领域一个子包，内部包含实体和 Mapper。

```text
domain/
├── user/
│   ├── model/
│   │   └── entity/
│   │       ├── UserAccount.java
│   │       ├── UserLoginLog.java
│   │       └── UserOAuthProvider.java
│   └── mapper/
│       ├── UserAccountMapper.java
│       ├── UserLoginLogMapper.java
│       └── UserOAuthProviderMapper.java
└── credit/
    ├── model/
    │   └── entity/
    │       ├── UserCredit.java
    │       ├── CreditTransaction.java
    │       └── CdkCode.java
    └── mapper/
        ├── UserCreditMapper.java
        ├── CreditTransactionMapper.java
        └── CdkCodeMapper.java
```

### 什么放 domain

- 被 admin 和 web 两端同时使用的**实体**和**Mapper**
- 典型场景：前台用户（admin 管理 + web 登录）、积分（admin 生成 CDK + web 激活）

### 什么不放 domain

- DTO / VO：属于各端的接口契约，放在各自的 `admin/model/` 或 `web/model/` 下
- Service：业务逻辑属于各端，admin 和 web 各自实现
- Controller：接口属于各端
- 仅被单端使用的实体（如 `AdminUser`、`AdminRole`）：继续放在 `admin/model/entity/`

### 规范

- 每个业务领域一个子包（如 `domain/user/`、`domain/credit/`），不要把所有实体平铺在 `domain/` 根下
- 实体继承 `com.docpilot.common.BaseEntity`
- Mapper 标注 `@Mapper` 注解，Spring Boot 自动扫描即可覆盖
- `type-aliases-package` 已配置通配符 `com.docpilot.domain.**.model.entity`，新增 domain 子包无需修改配置
- domain 层只放纯数据访问（实体 + Mapper），不放业务逻辑、不放 Service

### 新增 domain 子包流程

1. 创建 `domain/{领域名}/model/entity/` 和 `domain/{领域名}/mapper/`
2. 实体继承 `BaseEntity`，Mapper 继承 `BaseMapper<T>` 并标注 `@Mapper`
3. 无需修改 `application.yml`（通配符已覆盖）
4. admin/web 各自的 Service 注入 domain Mapper 使用

## web 包结构

当前 `web` 还处于初始化阶段，但目录规范应从第一天就固定下来：

```text
web/
├── controller/
├── service/
├── mapper/
└── model/
```

当前已存在：

- `web/controller/WebPublicController`

规范：

- `web` 只处理业务端接口
- 不复用 admin 的登录返回结构
- 不复用 admin 的菜单、RBAC、权限模型
- 业务端用户模型不要放到 `common`
- web 端数据库表与模型命名按业务语义命名，不需要 `admin_` / `Admin` 前缀

未来如果增加：

- `web/model/entity`：业务端实体
- `web/model/dto`：业务端请求 DTO
- `web/model/vo`：业务端响应 VO
- `web/service`：业务端业务逻辑
- `web/mapper`：业务端数据访问

## 资源目录说明

### `src/main/resources/application.yml`

- 单体应用统一配置入口
- 当前仍是一套数据源、一套 Redis、一套 Flyway

规范：

- 配置变更优先增量调整，不要随意复制多套配置
- 新的 MyBatis 扫描范围、Spring 名称、Swagger 配置等要与当前架构一致

### `src/main/resources/db/migration/`

- 放 Flyway 迁移脚本

规范：

- 命名格式：`V{版本}__{描述}.sql`
- 任何表结构变更都必须走 Flyway
- admin 自有表继续使用 `admin_*`
- web 端新表不需要 `admin_*`，禁止再混用后台表前缀

### `src/main/resources/mapper/`

- 放 MyBatis XML

规范：

- namespace 必须和对应 mapper 接口一致
- type / resultMap 的类名要与包路径同步更新

## 安全链路规范

当前已拆分为多条 `SecurityFilterChain`：

- admin 链：只处理 `/api/admin/**`
- web 链：只处理 `/api/v1/**`
- public 链：处理健康检查、Swagger、OpenAPI 等公开路径

统一路径常量在：

- `infra/security/SecurityPathConstants`

规范：

- admin 的认证与权限过滤器只应挂在 admin 链上
- web 接口不能再被 admin 的 RBAC 逻辑拦截
- 不允许在多个地方各自维护一份白名单

### 过滤器注册规则

admin 的自定义过滤器虽然是 Spring Bean，但**禁止作为全局 servlet filter 自动注册**。  
统一通过：

- `infra/security/FilterRegistrationConfig`

关闭自动注册，再由 `SecurityConfig` 显式挂到 admin 安全链。

## 公共协议规范

统一响应格式仍保持不变：

```json
{
  "code": 200,
  "message": "OK",
  "data": {}
}
```

使用规范：

- 成功：`R.ok()` / `R.ok(data)`
- 失败：`R.error(ResultCode.XXX)` / `R.error(code, message)`

当前公共协议类位置：

- `com.docpilot.common.R`
- `com.docpilot.common.ResultCode`
- `com.docpilot.common.BusinessException`
- `com.docpilot.common.PageResult`

## Controller 接口开发规范

### HTTP 方法

全站（admin + web）仅允许使用以下两种 HTTP 方法：

- `GET` — 查询类操作（列表、详情、导出等）
- `POST` — 写入类操作（创建、更新、删除、状态变更、批量操作等）

禁止使用 `PUT`、`PATCH`、`DELETE` 等其他方法。

### 路径参数

**严禁在 URL 路径中使用路径变量（`@PathVariable`）**。所有参数一律通过 `@RequestParam`（GET）或 `@RequestBody`（POST）传递。

禁止：

```java
// 禁止 — 路径参数
@GetMapping("/{id}")
public R<UserVO> getDetail(@PathVariable("id") Long id)

// 禁止 — 正则路径参数
@GetMapping("/{id:\\d+}/oauth-bindings")
public R<List<OAuthBindingVO>> listBindings(@PathVariable("id") Long id)

// 禁止 — PUT/PATCH/DELETE
@PutMapping("/{id}")
@PatchMapping("/{id}/status")
@DeleteMapping("/{id}")
```

正确：

```java
// 查询详情 — GET + RequestParam
@GetMapping("/detail")
public R<UserVO> getDetail(@RequestParam("id") Long id)

// 查询子资源 — GET + RequestParam
@GetMapping("/oauth-bindings")
public R<List<OAuthBindingVO>> listBindings(@RequestParam("userId") Long userId)

// 创建 — POST + RequestBody
@PostMapping("/create")
public R<UserVO> create(@RequestBody @Valid CreateUserDTO dto)

// 更新 — POST + RequestBody（DTO 中包含 id）
@PostMapping("/update")
public R<UserVO> update(@RequestBody @Valid UpdateUserDTO dto)

// 删除 — POST + RequestBody 或 RequestParam
@PostMapping("/delete")
public R<Void> delete(@RequestParam("id") Long id)

// 批量删除 — POST + RequestBody
@PostMapping("/batch-delete")
public R<Void> batchDelete(@RequestBody List<Long> ids)

// 状态变更 — POST + RequestBody
@PostMapping("/update-status")
public R<Void> updateStatus(@RequestBody @Valid UpdateStatusDTO dto)
```

> 说明：现有代码中仍存在使用 `@PathVariable`、`PUT`、`PATCH`、`DELETE` 的旧接口，后续新增接口必须遵守本规范，旧接口在重构时逐步迁移。

## admin 端开发观念（保留并继续执行）

### MVC 分层原则

严格分层，职责明确：

- `controller/`：接收请求、调用 service、返回结果
- `service/`：承载全部业务逻辑与事务
- `mapper/`：只做数据库 CRUD
- `util/`：纯工具，无状态

禁止：

- 在 controller 写业务逻辑
- 在 controller/util 直接操作数据库
- 在 mapper 写业务编排

### 依赖注入规范

统一使用**构造器注入 + `@RequiredArgsConstructor`**：

```java
@Service
@RequiredArgsConstructor
public class AuthServiceImpl {
    private final AdminUserMapper adminUserMapper;
    private final PasswordEncoder passwordEncoder;
}
```

禁止：

- `@Autowired` 字段注入
- 非必要的可变依赖字段
- 在业务类中手动 `new` 依赖

### OpenAPI 注解规范

后台接口仍强依赖 OpenAPI 生成前端代码，必须保持高质量注解：

- Controller 类：`@Tag(name = "英文tag名", description = "...")`
- 方法：`@Operation(operationId = "...", summary = "...", description = "...")`
- DTO/VO 字段：完整 `@Schema`

特别注意：

- `operationId` 必须稳定、明确
- 后台新增接口后，前端会基于文档重新生成 API

### 异常处理规范

- 业务校验失败统一抛 `BusinessException`
- Controller 禁止 `try-catch`
- 统一交给 `GlobalExceptionHandler`

示例：

```java
throw new BusinessException(ResultCode.PARAM_ERROR, "用户名已存在");
throw new BusinessException(ResultCode.NOT_FOUND, "角色不存在");
```

### 当前用户获取

后台统一使用：

- `SecurityUtils.getCurrentUser()`
- `SecurityUtils.getCurrentUserId()`
- `SecurityUtils.isSuperuser()`

禁止到处手写 `SecurityContextHolder` 取用户。

### 日志体系

后台保留四类日志，全部异步写库：

- API 请求日志：`admin_api_log`
- 登录日志：`admin_login_log`
- 操作审计日志：`admin_operation_log`
- 系统异常日志：`admin_error_log`

`@OperationLog` 继续标注在后台 CUD Service 方法上。

### 数据库与实体约定

- 后台自有数据库表统一 `admin_` 前缀
- 后台自有模型类统一 `Admin` 前缀
- web 端数据库表与模型不需要 `admin_` / `Admin` 前缀
- 后台实体继续继承 `com.docpilot.common.BaseEntity`
- 软删除继续走 `is_deleted`

### Redis 约定

Redis Key 前缀统一定义在 `common/redis/RedisKeys`，后台当前使用其中的 admin 命名空间条目，例如：

- `admin:captcha:*`
- `admin:token:blacklist:*`
- `admin:login:fail:*`
- `admin:user:refresh_token:*`
- `admin:online:session:*`
- `admin:system:config:*`

不要再写无前缀的通用 key，避免未来与 web 冲突。

## 开发边界规则

### admin 能做什么

- 可依赖 `common`
- 可依赖 `infra`
- 可维护后台专属表、权限、菜单、日志、系统配置

### web 能做什么

- 可依赖 `common`
- 可依赖 `infra`
- 可新增业务端表、业务端用户、业务端接口

### common 不能放什么

禁止放入：

- `AdminUser`
- `MenuVO`
- `RolePermissionFullVO`
- `AdminErrorLog`
- RBAC 服务
- 后台登录返回结构

### 共享业务模型怎么处理

当 admin 与 web 需要共享核心业务对象（如用户、积分、订单、文章）时：

- 实体 + Mapper 放 `domain/{领域名}/`（已落地，当前有 `domain/user/` 和 `domain/credit/`）
- DTO / VO / Service / Controller 仍放各自的 `admin/` 或 `web/` 下
- 不要放进 `common/`（common 只放技术协议）
- 不要放在 `admin/` 或 `web/` 里再跨边界引用

## Git 提交规范

### 自动提交原则

- 每完成一个独立修改，必须立即提交
- 每个 commit 只做一件事
- 提交前尽量完成编译或启动验证

### Conventional Commits

| 类型 | 说明 | 示例 |
|------|------|------|
| `feat` | 新功能 | `feat: 初始化web后端基础骨架` |
| `fix` | Bug 修复 | `fix: 修正web公开接口误入admin鉴权链` |
| `refactor` | 重构 | `refactor: 抽取公共响应协议到common` |
| `docs` | 文档更新 | `docs: 重写后端架构说明` |
| `test` | 测试相关 | `test: 增加web健康检查验证` |
| `chore` | 配置/构建 | `chore: 调整运行配置指向根启动类` |

### Commit Message 格式

```text
<type>: <简短描述>
```

要求：

- 描述使用中文
- 不加句号
- 保持单一主题、边界清晰
