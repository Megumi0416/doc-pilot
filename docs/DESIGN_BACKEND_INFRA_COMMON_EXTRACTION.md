# 后端基础设施抽取分析

> 创建日期：2026-04-20
> 最后更新：2026-04-20

## 适用范围

本文档用于分析 `spring-backend` 当前 `admin` 包中的配置类、工具类与基础设施适配代码，判断哪些应迁移到：

- `common`：真正跨 `admin` / `web` 共享的协议、常量、无状态工具
- `infra`：基础设施 Bean、客户端、序列化、持久化中间件、存储适配、安全链路装配

本文档明确不处理：

- admin / web JWT 认证实现的合并
- RBAC 逻辑抽象
- 业务实体抽象
- 文件业务模型共享

## 实施状态

截至 2026-04-20，以下项已落地：

- `IpUtils` 已迁移到 `common/util/IpUtils`
- `RedisConfig`、`JacksonConfig`、`PasswordEncoderConfig`、`CorsConfig`、`MinIOConfig`、`MyBatisPlusConfig`、`AsyncConfig` 已迁移到 `infra/config`
- 空壳 `WebMvcConfig` 已删除
- `MinioUtils` 已拆分为 `infra/storage/minio/MinioObjectUrlService` 与 `infra/storage/minio/MinioObjectPathHelper`

说明：

- 下文逐项分析仍保留迁移前的来源位置，用于说明为什么需要抽取
- 当前实现状态应以上述“已落地”列表和实际代码路径为准

## 影响范围

| 层级 | 涉及模块/文件 |
|------|---------------|
| 后端配置 | `spring-backend/src/main/java/com/docpilot/admin/config/` |
| 后端工具 | `spring-backend/src/main/java/com/docpilot/admin/util/` |
| 已有基础设施 | `spring-backend/src/main/java/com/docpilot/infra/` |
| 相关业务实现 | `spring-backend/src/main/java/com/docpilot/admin/service/impl/` |

## 1. 判断标准

### 1.1 进入 `common` 的标准

适合进入 `common` 的内容应同时满足：

- `admin` 和 `web` 都有明确复用价值
- 不绑定某一端的用户体系、权限模型、实体模型
- 更偏“技术共识”而不是“Bean 装配”
- 通常是常量、枚举、协议对象、纯工具、无状态辅助类

当前已经符合这类标准的典型例子：

- `R`
- `ResultCode`
- `BusinessException`
- `PageResult`
- `CaptchaUtil`
- `RedisKeys`

### 1.2 进入 `infra` 的标准

适合进入 `infra` 的内容通常是：

- Spring Bean 配置
- 中间件客户端配置
- 存储适配层
- 序列化配置
- MyBatis/Redis/MinIO/CORS/OpenAPI 等横切技术配置
- 面向多业务边界的基础设施能力

### 1.3 保留在 `admin` 的标准

应保留在 `admin` 的内容通常有这些特征：

- 直接依赖 admin 用户体系
- 直接依赖 admin RBAC
- 直接依赖 admin 表、admin service、admin mapper
- 逻辑只对后台管理端成立

## 2. 当前结论总览

### 2.1 可以优先迁移到 `infra`

建议优先迁移：

- `admin/config/MinIOConfig`
- `admin/config/RedisConfig`
- `admin/config/JacksonConfig`
- `admin/config/PasswordEncoderConfig`
- `admin/config/CorsConfig`
- `admin/config/MyBatisPlusConfig`

建议迁移前小改名或小拆分后再迁移：

- `admin/util/MinioUtils`
- `admin/config/AsyncConfig`
- `admin/config/SecurityConfig`
- `admin/config/FilterRegistrationConfig`

### 2.2 可以迁移到 `common`

建议迁移：

- `admin/util/IpUtils`

已经完成 common 化：

- `CaptchaUtil`
- `RedisKeys`

### 2.3 暂时保留在 `admin`

建议暂时保留：

- `admin/util/SecurityUtils`
- `admin/config/DynamicTaskScheduler`
- `admin/config/WebMvcConfig`

## 3. 配置类逐项分析

### 3.1 `MinIOConfig`

文件：

- `spring-backend/src/main/java/com/docpilot/admin/config/MinIOConfig.java`

建议目标：

- `infra/config/MinIOConfig`

结论：

- 这是非常典型的基础设施 Bean 配置，应尽快迁移到 `infra`

原因：

- 它只负责创建 `MinioClient`
- 依赖的是 `minio.*` 配置，不依赖 admin 实体和 service
- web 以后如果也要上传文件，必然复用同一个 `MinioClient`

注意点：

- 当前类里除了客户端初始化，还顺带做了默认桶创建和桶策略设置
- 其中 `avatars/`、`config/` 公开读这部分，已经开始带“业务目录约定”

建议做法：

1. 先把 `MinioClient` Bean 与桶初始化迁到 `infra`
2. 将“哪些目录公开读”这件事从配置类中拆出来
3. 后续由上层文件模块决定公开目录策略，或抽一个单独的 `StoragePathPolicy`

### 3.2 `RedisConfig`

文件：

- `spring-backend/src/main/java/com/docpilot/admin/config/RedisConfig.java`

建议目标：

- `infra/config/RedisConfig`

结论：

- 可以直接迁移到 `infra`

原因：

- 纯 RedisTemplate 序列化配置
- 不依赖 admin 模型
- web 认证、web 会话、web 缓存都会复用同一个 `RedisTemplate<String, Object>`

补充说明：

- 这类类留在 `admin/config` 会给人错误暗示，好像 Redis 只是后台专属

### 3.3 `JacksonConfig`

文件：

- `spring-backend/src/main/java/com/docpilot/admin/config/JacksonConfig.java`

建议目标：

- `infra/config/JacksonConfig`

结论：

- 可以直接迁移到 `infra`

原因：

- 它是全局 `ObjectMapper` Bean
- admin aspect、security、system config 已在用
- web DTO/VO、异常响应、后续文件接口也会共享

### 3.4 `PasswordEncoderConfig`

文件：

- `spring-backend/src/main/java/com/docpilot/admin/config/PasswordEncoderConfig.java`

建议目标：

- `infra/config/PasswordEncoderConfig`

结论：

- 可以直接迁移到 `infra`

原因：

- `PasswordEncoder` 明显不是 admin 专属
- web 用户注册登录一定会复用
- 这是认证底层能力，不属于某一端业务模型

### 3.5 `CorsConfig`

文件：

- `spring-backend/src/main/java/com/docpilot/admin/config/CorsConfig.java`

建议目标：

- `infra/config/CorsConfig`

结论：

- 可以直接迁移到 `infra`

原因：

- CORS 是整站级基础设施
- 当前配置已经同时服务 admin 与未来 web
- web 前端本地联调还会继续依赖它

额外建议：

- 后续同时补上 `http://localhost:7001`

### 3.6 `MyBatisPlusConfig`

文件：

- `spring-backend/src/main/java/com/docpilot/admin/config/MyBatisPlusConfig.java`

建议目标：

- `infra/config/MyBatisPlusConfig`

结论：

- 整体可迁，但要明确字段约定

原因：

- 分页插件显然是全局能力
- `MetaObjectHandler` 也更像技术约定，而不是 admin 业务逻辑

注意点：

- 当前自动填充默认写的是 `createTime`、`updateTime`、`isDeleted`
- 如果未来 web 实体继续采用这套字段名，就完全适合迁到 `infra`
- 如果 web 打算走完全不同字段命名，就需要把自动填充分离处理

建议：

- 仓库层面统一技术字段命名
- 然后把整个 `MyBatisPlusConfig` 迁入 `infra`

### 3.7 `AsyncConfig`

文件：

- `spring-backend/src/main/java/com/docpilot/admin/config/AsyncConfig.java`

建议目标：

- 先调整，再迁到 `infra/config/AsyncConfig`

结论：

- 有迁移价值，但建议先做一次命名清理

原因：

- 线程池本身是通用基础设施
- 但当前 Bean 名称是 `logExecutor`，语义更像 admin 日志专用

建议：

- 如果后面 web 登录日志、文件处理、通知投递也会走异步，应该改为更通用的执行器命名
- 例如保留 `logExecutor` 作为审计日志线程池，同时再增加更通用的 `applicationExecutor`

### 3.8 `SecurityConfig`

文件：

- `spring-backend/src/main/java/com/docpilot/admin/config/SecurityConfig.java`

建议目标：

- 暂不整类迁移
- 等 web 鉴权链落地后，拆分为“链路装配在 infra，过滤器实现留在 admin/web”

结论：

- 它不适合继续长期放在 `admin/config`
- 但也不建议现在直接机械搬到 `infra`

原因：

- 这个类已经同时在装配 `public`、`admin`、`web` 三条链
- 从“职责”上看，它更像全局安全编排器
- 但它当前直接依赖 admin 的 `JwtAuthenticationFilter` 和 `PermissionAuthorizationFilter`

正确方向：

- `SecurityFilterChain` 的总装配应逐步迁往 `infra/security`
- 具体的 admin filter、web filter 仍分别放在各自边界中

### 3.9 `FilterRegistrationConfig`

文件：

- `spring-backend/src/main/java/com/docpilot/admin/config/FilterRegistrationConfig.java`

建议目标：

- 暂不整类迁移
- 等 web 过滤器成型后，再迁到 `infra/security`

结论：

- 它和 `SecurityConfig` 一样，方向上属于全局安全基础设施
- 但当前实现仍明显围绕 admin filter

### 3.10 `DynamicTaskScheduler`

文件：

- `spring-backend/src/main/java/com/docpilot/admin/config/DynamicTaskScheduler.java`

结论：

- 现在不适合迁移

原因：

- 直接依赖 `AdminTaskConfigMapper`
- 直接依赖 `TaskExecutorService`、`LogCleanService`、`FileService`
- 任务注册表里的任务名和执行逻辑也完全是 admin 语义

后续如果要抽：

- 只能把“动态 Cron 调度引擎”拆成 infra
- 任务配置表、任务注册表、任务执行日志仍留在具体业务边界

### 3.11 `WebMvcConfig`

文件：

- `spring-backend/src/main/java/com/docpilot/admin/config/WebMvcConfig.java`

结论：

- 当前是空实现，建议直接删除

原因：

- 既不属于 admin 业务，也不构成基础设施能力
- 空壳类留着只会制造误导

## 4. 工具类逐项分析

### 4.1 `MinioUtils`

文件：

- `spring-backend/src/main/java/com/docpilot/admin/util/MinioUtils.java`

建议目标：

- 不建议原样迁移
- 建议拆成 infra 存储工具后再迁移

原因：

- `getPresignedUrl()` 是通用能力
- 但 `isPublicPath()` 中写死了 `avatars/`、`config/`，已经不再是纯技术能力

更合理的拆法：

1. 在 `infra/storage/minio/` 提供纯技术能力
2. 例如抽出：

- `MinioObjectUrlService`：负责 presigned URL
- `MinioObjectPathHelper`：负责对象 URL 拼装

3. 把“哪些路径公开”交给上层业务模块决定

对前台上传的意义：

- web 以后完全可以复用 `MinioClient` 和 presigned URL 生成
- 但不应被迫接受 admin 的 `avatars/` / `config/` 目录策略

### 4.2 `IpUtils`

文件：

- `spring-backend/src/main/java/com/docpilot/admin/util/IpUtils.java`

建议目标：

- `common` 或 `infra/web`

结论：

- 可以迁移

我的倾向：

- 放到 `common`

原因：

- 它是纯无状态工具
- admin aspect、异常处理、登录日志都在用
- web 登录日志、风控、限流也很可能复用

如果你希望 `common` 尽量轻，也可以放到 `infra/web`，但不要继续留在 `admin/util`

### 4.3 `SecurityUtils`

文件：

- `spring-backend/src/main/java/com/docpilot/admin/util/SecurityUtils.java`

结论：

- 必须留在 `admin`

原因：

- 直接依赖 `AdminUserDetails`
- 直接服务 admin 当前用户上下文
- web 未来应有单独的 `WebSecurityUtils`

## 5. 与文件上传能力相关的建议

你提到“前台以后也可能要上传文件”，这里最关键的结论是：

- `MinioClient` 应尽快迁到 `infra`
- `MinioUtils` 不能原样直接共享
- `FileServiceImpl` 不应该直接给 web 复用

原因：

- `FileServiceImpl` 深度依赖 `AdminFile`、`AdminUser`、`SystemConfig`
- 它的上传目录、回收站、孤儿扫描、头像归属、上传人信息都是 admin 语义

更合理的复用方式：

1. `infra` 提供存储底座：

- `MinioClient`
- presigned URL 生成
- 对象 URL 拼装
- 桶初始化

2. `admin` 提供后台文件业务：

- `AdminFile`
- 回收站
- 孤儿扫描
- 后台头像与系统配置图片管理

3. `web` 自己实现前台上传业务：

- 自己的上传目录规则
- 自己的表结构
- 自己的访问策略

如果未来 admin/web 真要共享一套文件元数据，再考虑抽 `domain/file`

## 6. 推荐迁移优先级

### 第一批：低风险、应尽快迁移

- `MinIOConfig` -> `infra/config`
- `RedisConfig` -> `infra/config`
- `JacksonConfig` -> `infra/config`
- `PasswordEncoderConfig` -> `infra/config`
- `CorsConfig` -> `infra/config`
- `IpUtils` -> `common`

### 第二批：轻微重构后迁移

- `MyBatisPlusConfig` -> `infra/config`
- `MinioUtils` -> 拆成 infra 存储工具
- `AsyncConfig` -> 调整命名后迁移

### 第三批：等 web 鉴权落地后再处理

- `SecurityConfig` -> 拆装配层后迁移到 `infra/security`
- `FilterRegistrationConfig` -> 一并迁移到 `infra/security`

### 保持不动

- `SecurityUtils`
- `DynamicTaskScheduler`
- admin JWT filter / RBAC filter / token provider
- `FileServiceImpl`

## 7. 推荐的最终分层样子

建议未来结构逐步演进为：

```text
common/
├── captcha/
├── redis/
├── util/
│   └── IpUtils.java
└── ...

infra/
├── config/
│   ├── AsyncConfig.java
│   ├── CorsConfig.java
│   ├── JacksonConfig.java
│   ├── MinIOConfig.java
│   ├── MyBatisPlusConfig.java
│   ├── PasswordEncoderConfig.java
│   └── RedisConfig.java
├── security/
│   ├── SecurityPathConstants.java
│   └── SecurityChainConfig.java
└── storage/
    └── minio/
        ├── MinioObjectUrlService.java
        └── MinioObjectPathHelper.java
```

## 8. 结论

如果只抓最重要的一句话：

- **认证实现要分边界，基础设施配置要往 `infra` 收，技术共识性常量和纯工具要往 `common` 收。**

你现在最值得优先动的，是把下面几项从 `admin` 挪出去：

- `MinIOConfig`
- `RedisConfig`
- `JacksonConfig`
- `PasswordEncoderConfig`
- `CorsConfig`
- `IpUtils`

然后第二批再处理：

- `MyBatisPlusConfig`
- `MinioUtils`
- `SecurityConfig`

这样一来，web 后续接入上传、注册登录、Redis、对象存储时，就不需要再从 admin 包里“借基础设施”了，边界会清晰很多。
