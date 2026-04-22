# Supabase OAuth 第三方登录集成方案

> 创建日期：2026-04-22
> 最后更新：2026-04-22
> 影响范围：`web-frontend`、`spring-backend/web`、数据库迁移

---

## 一、设计目标

1. **Supabase 仅做 OAuth 中转代理**：利用 Supabase Auth 完成 GitHub（及后续 Google 等）OAuth 授权流程，获取用户身份信息
2. **用户数据完全自管**：登录态、用户存储、会话管理全部由项目自身的后端 + PostgreSQL + Redis 负责
3. **与现有认证体系融合**：OAuth 登录后签发的 Token 与现有 `WebJwtTokenProvider` 体系一致，前端无需区分登录方式
4. **密码非必设**：OAuth 首次登录自动创建无密码账户，后续可选设置密码；已有密码账户可绑定 OAuth

---

## 二、整体架构

```
┌─────────────┐     ①signInWithOAuth      ┌──────────────┐
│  web-frontend│ ──────────────────────────▶│   Supabase   │
│  (React)     │                            │   Auth       │
│              │◀──── ②redirect + token ────│              │
│              │                            └──────────────┘
│              │                                   │
│              │     ③POST /api/v1/public/         │ OAuth flow
│              │       auth/oauth/login            │ with GitHub
│              │       { provider, supabaseToken }  │
│              │──────────────────────────▶┌──────────────┐
│              │                           │ Spring Boot  │
│              │◀──── ④WebLoginVO ─────────│ Backend      │
│              │      (accessToken,        │              │
│              │       refreshToken,       │ ⑤验证 Supabase│
│              │       user)               │   JWT        │
└─────────────┘                            │ ⑥查找/创建   │
                                           │   UserAccount│
                                           │ ⑦签发项目JWT │
                                           └──────────────┘
```

### 流程说明

| 步骤 | 描述 |
|------|------|
| ① | 前端调用 `supabase.auth.signInWithOAuth({ provider: 'github' })`，浏览器跳转到 GitHub 授权页 |
| ② | 用户授权后，Supabase 回调到前端 `redirectTo` 地址，SDK 自动从 URL fragment 解析出 Supabase JWT |
| ③ | 前端通过 `onAuthStateChange` 拿到 session，将 `access_token` 发送到后端 OAuth 登录接口 |
| ④ | 后端返回项目自己的 `WebLoginVO`（accessToken + refreshToken + user），与普通登录完全一致 |
| ⑤ | 后端使用 Supabase JWT Secret 验证 token 合法性，从中提取用户身份信息 |
| ⑥ | 根据 provider + provider_user_id 查找已有绑定，或自动创建新 UserAccount |
| ⑦ | 使用现有 `WebJwtTokenProvider` 签发项目 JWT，存入 Redis |

---

## 三、数据库变更

### 3.1 新增 `user_oauth_provider` 表

存储用户与第三方 OAuth 账号的绑定关系，支持一个用户绑定多个 OAuth 提供商。

```sql
-- V14__add_oauth_provider.sql

CREATE TABLE user_oauth_provider (
    id            BIGSERIAL PRIMARY KEY,
    user_id       BIGINT       NOT NULL,
    provider      VARCHAR(32)  NOT NULL,   -- 'github', 'google', ...
    provider_uid  VARCHAR(255) NOT NULL,   -- 第三方平台的用户唯一标识
    email         VARCHAR(255),            -- OAuth 返回的邮箱（可能为空）
    nickname      VARCHAR(128),            -- OAuth 返回的昵称
    avatar_url    VARCHAR(512),            -- OAuth 返回的头像
    raw_user_meta JSONB,                   -- Supabase user_metadata 原始数据（备查）
    is_deleted    INTEGER      NOT NULL DEFAULT 0,
    create_time   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_oauth_user FOREIGN KEY (user_id) REFERENCES user_account(id)
);

-- 同一 provider 下 provider_uid 唯一
CREATE UNIQUE INDEX uk_oauth_provider_uid
    ON user_oauth_provider (provider, provider_uid) WHERE is_deleted = 0;

-- 查询某用户的所有绑定
CREATE INDEX idx_oauth_user_id ON user_oauth_provider (user_id);
```

### 3.2 修改 `user_account` 表

当前 `password` 字段为 `NOT NULL`，OAuth 用户首次登录时没有密码，需要改为可空：

```sql
-- 同在 V14__add_oauth_provider.sql 中

ALTER TABLE user_account ALTER COLUMN password DROP NOT NULL;
```

---

## 四、后端实现

### 4.1 配置

在 `application.yml` 中新增 Supabase 配置：

```yaml
supabase:
  jwt-secret: ${SUPABASE_JWT_SECRET:your-supabase-jwt-secret}
```

> **关键说明**：这里的 `jwt-secret` 是 Supabase Dashboard > Settings > API > JWT Secret。
> 后端用它来验证 Supabase 签发的 JWT，确保 token 确实来自你的 Supabase 项目。
> 这与项目自身的 `web-jwt.secret` 是**两个不同的密钥**。

### 4.2 新增文件清单

```
spring-backend/src/main/java/com/docpilot/web/
├── controller/
│   └── WebOAuthPublicController.java    -- OAuth 公开接口
├── service/
│   ├── WebOAuthService.java             -- OAuth 服务接口
│   └── impl/
│       └── WebOAuthServiceImpl.java     -- OAuth 服务实现
├── model/
│   ├── dto/
│   │   └── OAuthLoginDTO.java           -- OAuth 登录请求
│   ├── entity/
│   │   └── UserOAuthProvider.java       -- OAuth 绑定实体
│   └── vo/
│       └── (复用 WebLoginVO)
├── mapper/
│   └── UserOAuthProviderMapper.java     -- OAuth 绑定 Mapper
└── security/
    └── SupabaseJwtVerifier.java         -- Supabase JWT 验证器
```

### 4.3 核心类设计

#### 4.3.1 SupabaseJwtVerifier

独立的 Supabase JWT 验证组件，与项目自身的 `WebJwtTokenProvider` 分离：

```java
@Component
public class SupabaseJwtVerifier {

    @Value("${supabase.jwt-secret}")
    private String supabaseJwtSecret;

    private Algorithm algorithm;

    @PostConstruct
    public void init() {
        algorithm = Algorithm.HMAC256(supabaseJwtSecret);
    }

    /**
     * 验证 Supabase JWT 并提取用户信息。
     * 返回 null 表示验证失败。
     */
    public SupabaseUser verify(String token) {
        try {
            DecodedJWT jwt = JWT.require(algorithm).build().verify(token);
            // 从 Supabase JWT claims 中提取信息
            // sub = Supabase 用户 UUID
            // email = 用户邮箱
            // user_metadata = { avatar_url, full_name, user_name, ... }
            // app_metadata = { provider, providers }
            String sub = jwt.getSubject();
            String email = jwt.getClaim("email").asString();
            Map<String, Object> userMetadata = jwt.getClaim("user_metadata").asMap();
            Map<String, Object> appMetadata = jwt.getClaim("app_metadata").asMap();

            String provider = (String) appMetadata.get("provider");
            String providerUid = extractProviderUid(userMetadata, provider);
            String nickname = extractNickname(userMetadata);
            String avatarUrl = (String) userMetadata.get("avatar_url");

            return new SupabaseUser(sub, provider, providerUid, email, nickname, avatarUrl, userMetadata);
        } catch (JWTVerificationException e) {
            log.warn("Supabase JWT 验证失败: {}", e.getMessage());
            return null;
        }
    }
}
```

> **Supabase JWT Claims 结构参考**（GitHub OAuth 场景）：
> ```json
> {
>   "sub": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
>   "email": "user@example.com",
>   "app_metadata": {
>     "provider": "github",
>     "providers": ["github"]
>   },
>   "user_metadata": {
>     "avatar_url": "https://avatars.githubusercontent.com/u/12345",
>     "full_name": "John Doe",
>     "user_name": "johndoe",
>     "preferred_username": "johndoe"
>   }
> }
> ```

#### 4.3.2 OAuthLoginDTO

```java
@Data
@Schema(description = "OAuth 登录请求")
public class OAuthLoginDTO {

    @NotBlank
    @Schema(description = "OAuth 提供商", example = "github")
    private String provider;

    @NotBlank
    @Schema(description = "Supabase 签发的 access_token")
    private String supabaseAccessToken;
}
```

#### 4.3.3 WebOAuthPublicController

```java
@Tag(name = "WebOAuthPublic", description = "前台 OAuth 登录公开接口")
@RestController
@RequestMapping("/api/v1/public/auth/oauth")
@RequiredArgsConstructor
public class WebOAuthPublicController {

    private final WebOAuthService webOAuthService;

    @Operation(summary = "OAuth 登录/注册", operationId = "oauthLogin")
    @PostMapping("/login")
    public R<WebLoginVO> oauthLogin(@RequestBody @Valid OAuthLoginDTO dto) {
        return R.ok(webOAuthService.oauthLogin(dto));
    }
}
```

#### 4.3.4 WebOAuthServiceImpl 核心逻辑

```java
@Service
@RequiredArgsConstructor
public class WebOAuthServiceImpl implements WebOAuthService {

    private final SupabaseJwtVerifier supabaseJwtVerifier;
    private final UserOAuthProviderMapper oauthProviderMapper;
    private final UserAccountMapper userAccountMapper;
    private final WebJwtTokenProvider webJwtTokenProvider;
    // ... 其他依赖

    @Override
    @Transactional
    public WebLoginVO oauthLogin(OAuthLoginDTO dto) {
        // 1. 验证 Supabase JWT
        SupabaseUser supabaseUser = supabaseJwtVerifier.verify(dto.getSupabaseAccessToken());
        if (supabaseUser == null) {
            throw new BusinessException(ResultCode.UNAUTHORIZED, "OAuth 认证失败");
        }

        // 2. 校验 provider 一致性
        if (!dto.getProvider().equals(supabaseUser.getProvider())) {
            throw new BusinessException(ResultCode.PARAM_ERROR, "OAuth 提供商不匹配");
        }

        // 3. 查找已有绑定
        UserOAuthProvider binding = oauthProviderMapper.selectOne(
            new LambdaQueryWrapper<UserOAuthProvider>()
                .eq(UserOAuthProvider::getProvider, supabaseUser.getProvider())
                .eq(UserOAuthProvider::getProviderUid, supabaseUser.getProviderUid())
                .eq(UserOAuthProvider::getIsDeleted, 0)
        );

        UserAccount userAccount;

        if (binding != null) {
            // 4a. 已绑定 → 直接查找用户
            userAccount = userAccountMapper.selectById(binding.getUserId());
            if (userAccount == null || userAccount.getIsDeleted() == 1) {
                throw new BusinessException(ResultCode.NOT_FOUND, "用户账号不存在");
            }
            if (userAccount.getStatus() != 1) {
                throw new BusinessException(ResultCode.ACCOUNT_LOCKED, "账户已被禁用");
            }
            // 更新 OAuth 信息（头像、昵称可能变化）
            updateOAuthBinding(binding, supabaseUser);
        } else {
            // 4b. 未绑定 → 尝试通过邮箱匹配已有账户，或创建新账户
            userAccount = findOrCreateAccount(supabaseUser);
            // 创建绑定关系
            createOAuthBinding(userAccount.getId(), supabaseUser);
        }

        // 5. 签发项目 JWT（与普通登录完全一致）
        return issueLoginTokens(userAccount);
    }

    private UserAccount findOrCreateAccount(SupabaseUser supabaseUser) {
        // 如果 OAuth 返回了邮箱，尝试匹配已有账户
        if (StrUtil.isNotBlank(supabaseUser.getEmail())) {
            UserAccount existing = userAccountMapper.selectOne(
                new LambdaQueryWrapper<UserAccount>()
                    .eq(UserAccount::getEmail, supabaseUser.getEmail())
                    .eq(UserAccount::getIsDeleted, 0)
            );
            if (existing != null) {
                return existing;
            }
        }

        // 创建新账户（无密码）
        UserAccount newUser = new UserAccount();
        newUser.setUsername(generateUniqueUsername(supabaseUser));
        newUser.setPassword(null);  // OAuth 用户无密码
        newUser.setNickname(StrUtil.blankToDefault(
            supabaseUser.getNickname(),
            supabaseUser.getProviderUid()
        ));
        newUser.setEmail(supabaseUser.getEmail());
        newUser.setAvatar(supabaseUser.getAvatarUrl());
        newUser.setStatus(1);
        userAccountMapper.insert(newUser);
        return newUser;
    }

    private String generateUniqueUsername(SupabaseUser supabaseUser) {
        // 优先使用 OAuth 用户名（如 GitHub username）
        String base = StrUtil.blankToDefault(
            supabaseUser.getProviderUid(),
            "user"
        );
        String candidate = base;
        int suffix = 1;
        while (userAccountMapper.selectCount(
            new LambdaQueryWrapper<UserAccount>()
                .eq(UserAccount::getUsername, candidate)
        ) > 0) {
            candidate = base + "_" + suffix++;
        }
        return candidate;
    }
}
```

### 4.4 接口路径规划

| 方法 | 路径 | 说明 | 认证 |
|------|------|------|------|
| POST | `/api/v1/public/auth/oauth/login` | OAuth 登录/自动注册 | 无需（公开） |
| GET | `/api/v1/auth/oauth/providers` | 查询当前用户已绑定的 OAuth 提供商 | 需要登录 |
| POST | `/api/v1/auth/oauth/bind` | 已登录用户绑定新的 OAuth 提供商 | 需要登录 |
| DELETE | `/api/v1/auth/oauth/unbind/{provider}` | 解绑 OAuth 提供商 | 需要登录 |

> 本期仅实现 `POST /api/v1/public/auth/oauth/login`，其余接口预留。

---

## 五、前端实现

### 5.1 Supabase 客户端初始化

在 `web-frontend` 中安装 Supabase SDK 并初始化：

```bash
npm install @supabase/supabase-js
```

新增 `web-frontend/src/lib/supabase.ts`：

```typescript
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
```

在 `.env` 中配置：

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### 5.2 OAuth 登录流程

在 `AuthPage.tsx` 的登录表单中增加 OAuth 按钮区域：

```
┌──────────────────────────────────┐
│         欢迎回来                  │
│  登录你的 Doc Pilot 工作区        │
│                                  │
│  [用户名输入框]                   │
│  [密码输入框]                     │
│  [验证码输入框]  [验证码图片]      │
│  [       登录按钮       ]         │
│                                  │
│  ─────── 或使用第三方登录 ──────── │
│                                  │
│  [ GitHub 登录 ]                 │
│  [ Google 登录 ] (灰色/即将推出)  │
│                                  │
│  还没有账号？ 立即注册             │
└──────────────────────────────────┘
```

### 5.3 前端 OAuth 登录核心逻辑

```typescript
// web-frontend/src/utils/oauth.ts

import { supabase } from '@/lib/supabase'
import { getWebAuthPublic } from '@/api/generated/web-auth-public/web-auth-public'
import { saveAuthSession } from '@/utils/auth-session'

const authApi = getWebAuthPublic()

/**
 * 发起 OAuth 登录。
 * 调用后浏览器会跳转到 Provider 授权页。
 */
export async function startOAuthLogin(provider: 'github' | 'google') {
  const { error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
    },
  })
  if (error) {
    throw new Error(error.message)
  }
}

/**
 * OAuth 回调处理。
 * 在 /auth/callback 页面中调用，从 Supabase session 中提取 token，
 * 发送到后端完成登录。
 */
export async function handleOAuthCallback(): Promise<boolean> {
  const { data: { session }, error } = await supabase.auth.getSession()
  if (error || !session) {
    return false
  }

  // 将 Supabase token 发送到后端
  const res = await authApi.oauthLogin({
    provider: session.user.app_metadata.provider,
    supabaseAccessToken: session.access_token,
  })

  if (res.code === 200 && res.data?.accessToken && res.data.refreshToken) {
    saveAuthSession(res.data)
    // 登出 Supabase（我们不需要维持 Supabase session）
    await supabase.auth.signOut()
    return true
  }

  return false
}
```

### 5.4 新增 OAuth 回调页面

新增 `web-frontend/src/pages/OAuthCallbackPage.tsx`：

```typescript
// 路由: /auth/callback
// 职责: Supabase OAuth 重定向回来后，自动提取 token 并完成后端登录

export function OAuthCallbackPage() {
  // 1. 页面加载时调用 handleOAuthCallback()
  // 2. 成功 → navigate('/workspace')
  // 3. 失败 → navigate('/auth') 并显示错误提示
  // 4. 加载中显示 spinner
}
```

路由注册：

```typescript
// web-frontend/src/router.tsx 中新增
{ path: '/auth/callback', element: <OAuthCallbackPage /> }
```

### 5.5 Supabase Dashboard 配置

1. **Authentication > Providers**：启用 GitHub，填入 GitHub OAuth App 的 Client ID 和 Client Secret
2. **Authentication > URL Configuration**：
   - Site URL: `http://localhost:7001`（开发环境）
   - Redirect URLs 添加: `http://localhost:7001/auth/callback`
3. **Settings > API**：记录 JWT Secret，配置到后端 `SUPABASE_JWT_SECRET` 环境变量

---

## 六、密码策略与账户合并

### 6.1 无密码账户处理

OAuth 首次登录创建的账户 `password` 为 `NULL`。当用户尝试用用户名+密码登录时：

```
现有登录逻辑（WebAuthServiceImpl.login）中：
1. 查到用户 → 检查 password 是否为 NULL
2. 如果 password 为 NULL → 返回特定错误码，提示"该账户通过第三方登录创建，请使用第三方登录或先设置密码"
3. 如果 password 不为 NULL → 正常验证密码
```

需要新增一个设置密码的接口（需登录态）：

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/v1/auth/password/set` | 首次设置密码（仅 password 为 NULL 时可用） |

### 6.2 账户合并策略

当 OAuth 返回的邮箱与已有 `user_account` 的邮箱匹配时：

- **自动绑定**：将 OAuth 提供商绑定到已有账户，不创建新账户
- **前提**：Supabase 已验证该邮箱属于该用户（GitHub OAuth 默认验证邮箱）
- **不覆盖**：不修改已有账户的用户名、昵称、头像等信息

---

## 七、安全考量

| 风险点 | 应对措施 |
|--------|----------|
| Supabase JWT 伪造 | 后端使用 Supabase JWT Secret 验证签名，不信任未验证的 token |
| Token 重放 | Supabase JWT 有过期时间（默认 1 小时），后端验证 `exp` claim |
| Provider 不匹配 | 后端校验 DTO 中的 provider 与 JWT claims 中的 provider 一致 |
| 邮箱冒用 | 仅信任 Supabase 已验证的邮箱进行账户匹配 |
| Supabase session 泄露 | OAuth 回调完成后立即 `supabase.auth.signOut()`，不维持 Supabase session |
| CSRF | OAuth 流程由 Supabase SDK 管理 state 参数 |

---

## 八、实施步骤

### Phase 1：基础 OAuth 登录（本期）

1. **数据库迁移**：新增 `user_oauth_provider` 表，`user_account.password` 改为可空
2. **后端**：
   - 新增 `SupabaseJwtVerifier` 组件
   - 新增 `UserOAuthProvider` 实体 + Mapper
   - 新增 `WebOAuthService` + `WebOAuthPublicController`
   - 修改 `WebAuthServiceImpl.login` 处理无密码账户
3. **前端**：
   - 安装 `@supabase/supabase-js`，新增 Supabase 客户端初始化
   - 新增 OAuth 回调页面 + 路由
   - `AuthPage.tsx` 登录表单增加 GitHub OAuth 按钮
   - Google 按钮预留（灰色不可点击，显示"即将推出"）
4. **配置**：Supabase Dashboard 启用 GitHub Provider，配置 Redirect URL

### Phase 2：账户管理（后续）

- 已登录用户绑定/解绑 OAuth 提供商
- 无密码账户设置密码
- 个人设置页展示已绑定的 OAuth 提供商

### Phase 3：更多 Provider（后续）

- Google OAuth（申请通过后启用）
- 其他 Provider 按需接入

---

## 九、环境变量清单

| 变量名 | 说明 | 示例 |
|--------|------|------|
| `SUPABASE_JWT_SECRET` | Supabase JWT Secret（Dashboard > Settings > API） | `your-super-secret-jwt-token-...` |
| `VITE_SUPABASE_URL` | Supabase 项目 URL | `https://xxxxx.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Supabase 匿名公钥 | `eyJhbGciOiJIUzI1NiIs...` |

> 注意：`VITE_SUPABASE_ANON_KEY` 是公开的匿名 Key，可以安全地暴露在前端代码中。
> `SUPABASE_JWT_SECRET` 是私密的，只能放在后端环境变量中。
