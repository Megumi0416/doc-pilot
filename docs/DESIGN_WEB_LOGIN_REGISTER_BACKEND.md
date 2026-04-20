# 前台登录注册后端方案

> 创建日期：2026-04-20
> 最后更新：2026-04-20

## 适用范围

本文档用于规划 `spring-backend` 中前台用户登录注册能力的第一期后端实现，目标覆盖：

- 前台用户注册
- 前台用户登录
- 前台 Token 刷新与登出
- 前台鉴权链路
- 前台认证相关数据库迁移

本方案明确不包含：

- 前端页面与状态管理实现
- 细粒度 RBAC
- 多端复杂会话管理
- 邮箱/短信验证码、找回密码、第三方登录

## 影响范围

| 层级 | 涉及模块/文件 |
|------|---------------|
| 后端控制层 | `spring-backend/src/main/java/com/docpilot/web/controller/` |
| 后端业务层 | `spring-backend/src/main/java/com/docpilot/web/service/` |
| 后端数据层 | `spring-backend/src/main/java/com/docpilot/web/mapper/` |
| 前台认证安全 | `spring-backend/src/main/java/com/docpilot/web/security/` |
| 统一安全配置 | `spring-backend/src/main/java/com/docpilot/infra/security/SecurityConfig.java` |
| 过滤器注册控制 | `spring-backend/src/main/java/com/docpilot/infra/security/FilterRegistrationConfig.java` |
| 安全路径常量 | `spring-backend/src/main/java/com/docpilot/infra/security/SecurityPathConstants.java` |
| 通用工具与常量 | `spring-backend/src/main/java/com/docpilot/common/` |
| 通用基础设施配置 | `spring-backend/src/main/java/com/docpilot/infra/config/` |
| 应用配置 | `spring-backend/src/main/resources/application.yml` |
| 数据迁移 | `spring-backend/src/main/resources/db/migration/` |

## 1. 当前现状

当前仓库已经具备以下基础：

- 后端已按 `admin` / `web` 边界拆分
- `SecurityConfig` 已迁移到 `infra/security`，并预留 `webSecurityFilterChain`
- `FilterRegistrationConfig` 已迁移到 `infra/security`，用于关闭过滤器全局自动注册
- `SecurityPathConstants` 已有 `/api/v1/**` 与 `/api/v1/public/**` 路径常量
- `OpenApiConfig` 已为 `web` 分组生成 `/api-docs/web`
- `web/controller/UserLoginController.java` 目前只是健康检查占位
- MyBatis-Plus 的 mapper 扫描已经包含 `com.docpilot.web.mapper`

已确认并修复的基础设施问题：

- `mybatis-plus.type-aliases-package` 原本只扫描 `com.docpilot.admin.model.entity`
- 现已扩展为同时扫描 `com.docpilot.admin.model.entity,com.docpilot.web.model.entity`
- 这样 `web` 侧后续编写 XML 时，可以安全使用实体别名

当前可直接复用的基础设施：

- `com.docpilot.common.captcha.CaptchaUtil`
- `com.docpilot.common.redis.RedisKeys`
- `com.docpilot.common.util.IpUtils`
- `infra/config/PasswordEncoderConfig`
- `infra/config/RedisConfig`
- `infra/config/JacksonConfig`
- `infra/config/CorsConfig`

当前仍需为 web 单独实现的能力：

- `WebJwtTokenProvider`
- `WebJwtAuthenticationFilter`
- `WebSecurityUtils`
- `web` 用户表、DTO/VO、Service、Controller

## 2. 设计目标

### 2.1 核心目标

- 前台用户体系与 admin 完全隔离
- 前台 Token 与 admin Token 完全隔离
- 前台鉴权仅做“是否登录”的 Token 校验，不引入 RBAC 过滤器
- 前台接口遵守 `/api/v1/**` 与 `/api/v1/public/**` 命名空间
- 结构尽量复用现有技术栈：Spring Security、JWT、Redis、Flyway、MyBatis-Plus、OpenAPI

### 2.2 隔离原则

前台认证能力不应直接复用以下 admin 专属实现：

- `com.docpilot.admin.security.JwtTokenProvider`
- `com.docpilot.admin.security.JwtAuthenticationFilter`
- `com.docpilot.admin.security.PermissionAuthorizationFilter`
- `com.docpilot.admin.model.entity.AdminUser`
- admin 登录返回结构中的菜单、权限相关字段

理由：

- admin 与 web 不是同一用户体系
- admin Token 不应被 web 链路接受，反之亦然
- web 不需要 RBAC，不应强行复用 admin 权限过滤器
- Redis key 命名空间必须隔离，避免刷新、拉黑、验证码互相污染
- admin 的切面、操作审计、错误日志副作用已按 admin 范围收敛，web 不应再挂接到这些 admin 专属横切逻辑上

## 3. 建议的目录结构

建议在 `com.docpilot.web` 下补齐以下结构：

```text
web/
├── controller/
│   ├── WebAuthPublicController.java
│   ├── WebAuthController.java
│   └── WebPublicController.java
├── mapper/
│   ├── UserAccountMapper.java
│   └── UserLoginLogMapper.java
├── model/
│   ├── dto/
│   │   ├── WebLoginDTO.java
│   │   ├── WebRegisterDTO.java
│   │   ├── WebRefreshTokenDTO.java
│   │   └── WebLogoutDTO.java
│   ├── entity/
│   │   ├── UserAccount.java
│   │   └── UserLoginLog.java
│   └── vo/
│       ├── WebCaptchaVO.java
│       ├── WebLoginVO.java
│       └── WebUserVO.java
├── security/
│   ├── WebJwtTokenProvider.java
│   ├── WebJwtAuthenticationFilter.java
│   ├── WebUserPrincipal.java
│   └── WebSecurityUtils.java
├── service/
│   ├── WebAuthService.java
│   ├── WebUserService.java
│   └── impl/
│       ├── WebAuthServiceImpl.java
│       └── WebUserServiceImpl.java
```

说明：

- web 认证相关 Redis key 统一使用 `com.docpilot.common.redis.RedisKeys` 中的 `WEB_*` 条目
- `WebUserPrincipal` 只保留当前登录用户最小必要信息，不承载 RBAC 权限
- `PasswordEncoder`、`RedisTemplate`、`ObjectMapper`、CORS 配置已经在 `infra/config` 就位，web 直接复用即可

## 4. API 方案

### 4.1 公开接口

公开接口统一挂在 `/api/v1/public/auth/**`：

| 方法 | 路径 | operationId | 说明 |
|------|------|-------------|------|
| GET | `/api/v1/public/auth/captcha` | `getWebCaptcha` | 获取前台图形验证码 |
| POST | `/api/v1/public/auth/register` | `registerWebUser` | 前台用户注册 |
| POST | `/api/v1/public/auth/login` | `loginWebUser` | 前台用户登录 |
| POST | `/api/v1/public/auth/refresh` | `refreshWebToken` | 刷新前台 Token |

建议放到 `WebAuthPublicController`。

### 4.2 受保护接口

受保护接口统一挂在 `/api/v1/auth/**`：

| 方法 | 路径 | operationId | 说明 |
|------|------|-------------|------|
| POST | `/api/v1/auth/logout` | `logoutWebUser` | 前台用户登出 |
| GET | `/api/v1/auth/me` | `getCurrentWebUser` | 获取当前登录用户信息 |

建议放到 `WebAuthController`。

### 4.3 接口建议

第一期注册登录建议采用：

- 注册：`username + password + confirmPassword + nickname + captcha`
- 登录：`username + password + captcha`
- 可选字段：`email`、`phone`

如果业务很快会走邮箱登录，可将登录入参调整为：

- `loginAccount` 统一接收用户名或邮箱

但如果当前还没有邮箱验证体系，第一期建议先做 `username`，缩小范围。

## 5. 返回结构建议

前台登录返回不要复用 admin 的 `LoginVO`，建议单独定义 `WebLoginVO`：

```json
{
  "code": 200,
  "message": "OK",
  "data": {
    "accessToken": "xxx",
    "refreshToken": "xxx",
    "tokenType": "Bearer",
    "expiresIn": 1800,
    "user": {
      "id": 1,
      "username": "alice",
      "nickname": "Alice",
      "avatar": null
    }
  }
}
```

不要包含：

- 菜单树
- 权限点
- 角色列表
- 开发者模式相关字段

## 6. 数据库迁移方案

### 6.1 命名原则

根据当前仓库约定：

- admin 自有表必须使用 `admin_` 前缀
- web 自有表不需要 `admin_` 前缀

因此前台用户表建议采用业务语义命名，不使用 `admin_`：

- `user_account`
- `user_login_log`

### 6.2 第一阶段表设计

#### `user_account`

```sql
CREATE TABLE user_account (
    id              BIGSERIAL PRIMARY KEY,
    username        VARCHAR(64)  NOT NULL,
    password        VARCHAR(255) NOT NULL,
    nickname        VARCHAR(64)  NOT NULL,
    email           VARCHAR(128),
    phone           VARCHAR(32),
    avatar          VARCHAR(255),
    status          INTEGER      NOT NULL DEFAULT 1,
    last_login_time TIMESTAMP,
    is_deleted      INTEGER      NOT NULL DEFAULT 0,
    create_time     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX uk_user_account_username ON user_account(username);
CREATE UNIQUE INDEX uk_user_account_email ON user_account(email) WHERE email IS NOT NULL;
CREATE UNIQUE INDEX uk_user_account_phone ON user_account(phone) WHERE phone IS NOT NULL;
CREATE INDEX idx_user_account_status ON user_account(status);
CREATE INDEX idx_user_account_deleted ON user_account(is_deleted);
```

字段说明：

- `status`：`1` 正常，`0` 禁用
- `is_deleted`：逻辑删除
- `last_login_time`：便于运营排查与后续个人中心展示

#### `user_login_log`

```sql
CREATE TABLE user_login_log (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT,
    username    VARCHAR(64)  NOT NULL,
    status      VARCHAR(32)  NOT NULL,
    ip          VARCHAR(64),
    user_agent  TEXT,
    message     VARCHAR(255),
    is_deleted  INTEGER      NOT NULL DEFAULT 0,
    create_time TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_user_login_log_user_id ON user_login_log(user_id);
CREATE INDEX idx_user_login_log_username ON user_login_log(username);
CREATE INDEX idx_user_login_log_create_time ON user_login_log(create_time);
```

### 6.3 Flyway 建议

建议新增一个迁移脚本：

```text
V13__init_web_auth_schema.sql
```

第一期直接包含：

- `user_account`
- `user_login_log`

如果后面还要补邮箱验证码、重置密码 token，再追加新版本迁移，不要把未来预留字段一次性塞进首个脚本。

## 7. MyBatis-Plus 与实体约定

### 7.1 当前注意点

当前项目的 mapper 扫描已经包含：

- `com.docpilot.admin.mapper`
- `com.docpilot.web.mapper`

但实体别名扫描此前只包含 admin，现已修复为同时包含：

- `com.docpilot.admin.model.entity`
- `com.docpilot.web.model.entity`

### 7.2 建议

- web 实体不要继承 `admin.common.BaseEntity`
- 但建议保留相同的技术字段：`id/create_time/update_time/is_deleted`
- 这样可以与当前 MyBatis-Plus 全局逻辑删除配置保持一致
- XML 中如需使用别名，避免出现与 admin 重名的实体类短名

## 8. Redis 方案

web 认证相关 Redis key 必须独立命名空间，建议统一定义在 `com.docpilot.common.redis.RedisKeys`：

| 枚举项 | 前缀 |
|------|------|
| `WEB_CAPTCHA` | `web:captcha` |
| `WEB_TOKEN_BLACKLIST` | `web:token:blacklist` |
| `WEB_LOGIN_FAIL` | `web:login:fail` |
| `WEB_USER_REFRESH_TOKEN` | `web:user:refresh_token` |

如果未来需要在线用户会话，再增加：

| 枚举项 | 前缀 |
|------|------|
| `WEB_ONLINE_SESSION` | `web:online:session` |

说明：

- 前台 Token 黑名单不能写入 `admin:token:blacklist:*`
- 前台验证码不能写入 `admin:captcha:*`
- 前台刷新 token 存储不能写入 `admin:user:refresh_token:*`
- 推荐直接使用 `RedisKeys.WEB_CAPTCHA`、`RedisKeys.WEB_TOKEN_BLACKLIST`、`RedisKeys.WEB_LOGIN_FAIL`、`RedisKeys.WEB_USER_REFRESH_TOKEN`

## 9. Token 方案

### 9.1 必须独立于 admin

建议新增 `WebJwtTokenProvider`，不要直接复用 admin 的 `JwtTokenProvider`。

理由：

- 签名密钥建议隔离
- Token claim 可独立演进
- 黑名单 Redis key 命名空间独立
- 后续即使 admin 增加角色、租户、设备信息，也不会影响 web token

### 9.2 配置建议

建议在 `application.yml` 中新增：

```yaml
web-jwt:
  secret: ${web-jwt.secret:change-me-in-production}
  access-expiration: ${web-jwt.access-expiration:1800000}
  refresh-expiration: ${web-jwt.refresh-expiration:604800000}
```

建议默认值：

- access token：30 分钟
- refresh token：7 天

### 9.3 Claim 建议

第一期只保留最小必要 claim：

- `userId`
- `username`
- `tokenType`

不建议把昵称、头像、状态等冗余信息塞进 Token。

## 10. 登录注册业务流程

### 10.1 获取验证码

复用已经抽到 `common` 的验证码工具：

- 使用 `com.docpilot.common.captcha.CaptchaUtil`
- 调用时传入 web 命名空间前缀 `web:captcha`

返回：

- `captchaKey`
- `captchaImage`
- `type`

### 10.2 注册流程

建议流程：

1. 校验 `username`、`password`、`confirmPassword`、`nickname`、`captcha`
2. 校验图形验证码
3. 检查用户名是否已存在
4. 如传入 `email` / `phone`，校验唯一性
5. 使用 `infra/config/PasswordEncoderConfig` 提供的 `PasswordEncoder`（BCrypt）加密密码
6. 插入 `user_account`
7. 记录 `user_login_log`，状态记为 `register`
8. 建议直接自动登录，返回 `WebLoginVO`

自动登录的理由：

- 注册后用户体验更顺滑
- 后端逻辑与登录流程天然复用

### 10.3 登录流程

建议流程：

1. 检查 Redis `web:login:fail:{username}`
2. 校验图形验证码
3. 根据 `username` 查询 `user_account`
4. 检查 `status == 1`
5. 比对密码
6. 登录失败时累计失败次数并设置 TTL
7. 登录成功后清理失败次数
8. 生成 web access token + web refresh token
9. 将 refresh token 写入 `web:user:refresh_token:{userId}`
10. 更新 `last_login_time`
11. 写入 `user_login_log`
12. 返回 `WebLoginVO`

### 10.4 刷新流程

建议流程：

1. 校验 refresh token 签名与类型
2. 检查 `web:token:blacklist:{token}`
3. 检查 Redis 中存储的当前有效 refresh token 是否匹配
4. 重新签发新的 access token 与 refresh token
5. 拉黑旧 refresh token
6. 覆盖 Redis 中存储的新 refresh token
7. 返回新的 `WebLoginVO`

### 10.5 登出流程

建议流程：

1. 从 `Authorization` 提取 access token
2. 将 access token 写入 `web:token:blacklist:{token}`
3. 根据 token 提取 `userId`
4. 删除 `web:user:refresh_token:{userId}`
5. 如需要，更进一步拉黑当前 refresh token

## 11. 前台鉴权链路方案

### 11.1 目标

前台鉴权只做一件事：

- 判断请求是否携带有效的前台 access token

不做：

- 权限点校验
- 菜单鉴权
- 角色过滤

### 11.2 过滤器设计

建议新增 `WebJwtAuthenticationFilter`：

处理流程：

1. 从 `Authorization` 读取 Bearer Token
2. 检查 `web:token:blacklist:{token}`
3. 校验签名与过期时间
4. 判断 tokenType 必须为 `access`
5. 从 token 取出 `userId`
6. 查询 `user_account`
7. 如用户存在且 `status == 1`，构造 `UsernamePasswordAuthenticationToken`
8. 设置到 `SecurityContextHolder`

注意：

- `authorities` 直接传空集合即可
- 前台没有 `PermissionAuthorizationFilter`

### 11.3 SecurityConfig 改造建议

当前 `webSecurityFilterChain` 是：

- `WEB_PUBLIC_PATHS` 放行
- 其它请求 `denyAll()`

建议改为：

1. 为公开前台认证接口新增路径常量，例如：

```java
public static final String[] WEB_AUTH_PUBLIC_PATHS = {
    "/api/v1/public/auth/**"
};
```

2. 将 `webSecurityFilterChain` 调整为：

- `requestMatchers(SecurityPathConstants.WEB_PUBLIC_PATHS).permitAll()`
- `requestMatchers(SecurityPathConstants.WEB_AUTH_PUBLIC_PATHS).permitAll()`
- 其余 `/api/v1/**` 请求 `authenticated()`
- 在 `UsernamePasswordAuthenticationFilter` 前挂载 `WebJwtAuthenticationFilter`

这样链路会变成：

```text
/api/v1/public/**         -> permitAll
/api/v1/public/auth/**    -> permitAll
/api/v1/** 其它接口       -> 仅要求有效 web access token
```

补充：

- `SecurityConfig` 当前位于 `infra/security/SecurityConfig.java`
- 如果新增 `WebJwtAuthenticationFilter`，应同步更新 `infra/security/FilterRegistrationConfig.java`
- 目的不是把 web filter 设为全局 servlet filter，而是只允许它被显式挂到 web 安全链上

### 11.4 当前用户获取

建议新增 `WebSecurityUtils`，提供：

- `getCurrentUser()`
- `getCurrentUserId()`

避免后续在 web controller / service 到处手写 `SecurityContextHolder`。

## 12. OpenAPI 与 Controller 规范

web 端同样应按生成代码驱动前端：

- Controller 类加 `@Tag`
- 公开认证接口与受保护接口分别使用稳定的 `operationId`
- DTO/VO 字段补齐 `@Schema`

推荐 `operationId`：

- `getWebCaptcha`
- `registerWebUser`
- `loginWebUser`
- `refreshWebToken`
- `logoutWebUser`
- `getCurrentWebUser`

## 13. 与现有配置的衔接建议

### 13.1 `application.yml`

除本次已修复的 `type-aliases-package` 外，后续实施时还建议同步调整：

- 增加 `web-jwt.*`
- `cors.allowed-origins` 增加 `http://localhost:7001`

原因：

- `web-frontend` 默认开发端口是 `7001`
- 否则前台本地联调会遇到跨域问题

当前已可直接复用：

- `infra/config/RedisConfig`
- `infra/config/JacksonConfig`
- `infra/config/PasswordEncoderConfig`
- `infra/config/CorsConfig`

### 13.2 `UserLoginController`

当前 `web/controller/UserLoginController.java` 仅为健康检查占位。

建议后续处理方式：

- 删除该占位接口，避免 `/api/v1/login/health` 这种临时路径继续保留
- 用正式的 `WebAuthPublicController` / `WebAuthController` 替换

## 14. 推荐实施顺序

建议按下面顺序推进，减少返工：

1. 新增 Flyway：`V13__init_web_auth_schema.sql`
2. 新增 web 实体、mapper、service、controller、VO/DTO
3. 使用 `common.redis.RedisKeys` 中的 `WEB_*` 条目
4. 新增 `WebJwtTokenProvider`
5. 新增 `WebJwtAuthenticationFilter`
6. 新增 `WebSecurityUtils`
7. 改造 `SecurityPathConstants`
8. 改造 `infra/security/SecurityConfig` 的 `webSecurityFilterChain`
9. 更新 `infra/security/FilterRegistrationConfig`
10. 补充 OpenAPI 注解
11. 编译验证与接口自测
12. 再让前端基于 `/api-docs/web` 生成 API

## 15. 第一阶段建议范围

如果希望尽快落地，建议第一阶段只做：

- 图形验证码
- 注册
- 登录
- 刷新 token
- 登出
- 获取当前用户
- `user_account` / `user_login_log`
- 单纯 token 鉴权

暂不做：

- 找回密码
- 邮箱验证码
- 手机验证码
- 第三方登录
- 细粒度权限
- 在线设备管理
- 单设备登录限制

这套范围可以较低成本完成前台基础账号体系，同时与 admin 清晰隔离，为后续业务端接口开发提供稳定底座。
