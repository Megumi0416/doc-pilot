# 积分系统与 CDK 激活码设计方案

> 创建日期：2026-04-24
> 最后更新：2026-04-24
> 影响范围：`spring-backend/domain/credit`、`spring-backend/web`、`spring-backend/admin`、`web-frontend`、`admin-frontend`、数据库迁移

---

## 一、设计目标

1. **CDK 激活码充值**：以激活码（CDK）作为基础充值方式，用户输入 CDK 即可获得对应积分
2. **后台积分管理**：管理员可批量生成 CDK、查看 CDK 使用情况、作废 CDK
3. **前台积分展示**：用户在侧边栏可见剩余积分，支持刷新和快捷充值入口
4. **积分流水**：所有积分变动均有完整日志，后台独立积分流水页面支持按用户筛选，前台用户表积分可点击跳转
5. **可扩展**：预留 Stripe 等支付渠道接入能力，充值来源字段可区分不同渠道

---

## 二、数据库设计

### 2.1 新增表（V16 迁移）

#### `user_credit` — 用户积分账户

每个用户一条记录，记录当前可用积分余额。

```sql
CREATE TABLE user_credit (
    id            BIGSERIAL    PRIMARY KEY,
    user_id       BIGINT       NOT NULL UNIQUE,
    balance       BIGINT       NOT NULL DEFAULT 0,
    total_earned  BIGINT       NOT NULL DEFAULT 0,
    total_spent   BIGINT       NOT NULL DEFAULT 0,
    is_deleted    INTEGER      NOT NULL DEFAULT 0,
    create_time   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_credit_user FOREIGN KEY (user_id) REFERENCES user_account(id)
);

CREATE INDEX idx_user_credit_user_id ON user_credit (user_id);
```

| 字段 | 说明 |
|------|------|
| `balance` | 当前可用积分（可消费余额） |
| `total_earned` | 累计获得积分（充值 + 管理员调整增加） |
| `total_spent` | 累计消费积分 |

> 设计说明：使用独立表而非在 `user_account` 上加字段，便于后续积分体系独立演进，也避免高频更新影响用户主表。

#### `credit_transaction` — 积分流水

所有积分变动的完整记录。

```sql
CREATE TABLE credit_transaction (
    id              BIGSERIAL    PRIMARY KEY,
    user_id         BIGINT       NOT NULL,
    type            VARCHAR(32)  NOT NULL,
    amount          BIGINT       NOT NULL,
    balance_before  BIGINT       NOT NULL,
    balance_after   BIGINT       NOT NULL,
    source          VARCHAR(32)  NOT NULL DEFAULT 'cdk',
    reference_id    VARCHAR(128),
    description     VARCHAR(255),
    operator_id     BIGINT,
    is_deleted      INTEGER      NOT NULL DEFAULT 0,
    create_time     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_transaction_user FOREIGN KEY (user_id) REFERENCES user_account(id)
);

CREATE INDEX idx_credit_tx_user_id ON credit_transaction (user_id);
CREATE INDEX idx_credit_tx_type ON credit_transaction (type);
CREATE INDEX idx_credit_tx_source ON credit_transaction (source);
CREATE INDEX idx_credit_tx_create_time ON credit_transaction (create_time);
```

| 字段 | 说明 |
|------|------|
| `type` | 变动类型：`recharge`（充值）、`consume`（消费）、`refund`（退款）、`adjust`（管理员调整） |
| `amount` | 变动数量（正数为增加，负数为减少） |
| `balance_before` | 变动前余额 |
| `balance_after` | 变动后余额 |
| `source` | 来源渠道：`cdk`、`stripe`、`admin`（管理员手动）、`system`（系统） |
| `reference_id` | 关联单号（CDK 码 / Stripe 订单号 / 等） |
| `operator_id` | 操作人 ID（管理员调整时记录管理员 ID，用户自助操作为 NULL） |

#### `cdk_code` — CDK 激活码

```sql
CREATE TABLE cdk_code (
    id            BIGSERIAL    PRIMARY KEY,
    code          VARCHAR(64)  NOT NULL,
    credits       BIGINT       NOT NULL,
    status        VARCHAR(16)  NOT NULL DEFAULT 'unused',
    batch_no      VARCHAR(64),
    used_by       BIGINT,
    used_time     TIMESTAMP,
    created_by    BIGINT       NOT NULL,
    remark        VARCHAR(255),
    is_deleted    INTEGER      NOT NULL DEFAULT 0,
    create_time   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_cdk_created_by FOREIGN KEY (created_by) REFERENCES admin_user(id)
);

CREATE UNIQUE INDEX uk_cdk_code ON cdk_code (code) WHERE is_deleted = 0;
CREATE INDEX idx_cdk_status ON cdk_code (status);
CREATE INDEX idx_cdk_batch_no ON cdk_code (batch_no);
CREATE INDEX idx_cdk_created_by ON cdk_code (created_by);
CREATE INDEX idx_cdk_used_by ON cdk_code (used_by);
```

| 字段 | 说明 |
|------|------|
| `code` | CDK 码（唯一，格式如 `DP-XXXX-XXXX-XXXX`） |
| `credits` | 该 CDK 对应的积分额度 |
| `status` | 状态：`unused`（未使用）、`used`（已使用）、`revoked`（已作废） |
| `batch_no` | 批次号（同一次批量生成的 CDK 共享一个批次号，便于管理） |
| `used_by` | 使用者 user_account.id |
| `used_time` | 使用时间 |
| `created_by` | 创建者 admin_user.id |
| `remark` | 备注（生成时可填写用途说明） |

### 2.2 CDK 码格式

格式：`DP-XXXX-XXXX-XXXX`（12 位有效字符，大写字母 + 数字，排除易混淆字符 0/O/1/I/L）

字符集：`ABCDEFGHJKMNPQRSTUVWXYZ23456789`（30 个字符）

生成方式：`SecureRandom` 随机生成，数据库唯一索引保证不重复。

---

## 三、后端设计

### 3.1 包结构与职责划分

积分相关的实体和 Mapper 是 admin/web 两端共享的核心业务对象，按照项目 `domain/` 包的定位（解决"业务共享"），统一放在 `domain/credit/` 下。

这与已有的 `domain/user/` 模式一致：实体 + Mapper 放 domain，admin/web 各自的 Controller、Service、DTO、VO 放各自包内。

#### domain 层（共享实体 + Mapper）

```
spring-backend/src/main/java/com/docpilot/domain/credit/
├── model/
│   └── entity/
│       ├── UserCredit.java              -- 用户积分账户实体
│       ├── CreditTransaction.java       -- 积分流水实体
│       └── CdkCode.java                -- CDK 激活码实体
└── mapper/
    ├── UserCreditMapper.java            -- 积分账户 Mapper
    ├── CreditTransactionMapper.java     -- 积分流水 Mapper
    └── CdkCodeMapper.java              -- CDK Mapper
```

> Mapper 放在 domain 层的理由：积分相关的三张表被 admin 端（生成 CDK、查看流水、调整积分）和 web 端（激活 CDK、查余额、查流水）同时使用。如果 Mapper 分别放在 admin/web 下，会出现两端各写一份相同的 Mapper 接口，违反 DRY 原则。domain 层的 Mapper 是纯数据访问，不含业务逻辑，admin/web 各自的 Service 负责各自的业务规则。

#### admin 端（后台管理）

```
spring-backend/src/main/java/com/docpilot/admin/
├── controller/
│   ├── CreditCdkController.java           -- CDK 管理接口
│   └── CreditTransactionController.java   -- 积分流水管理接口
├── service/
│   ├── CreditAdminService.java            -- 积分管理服务接口
│   └── impl/
│       └── CreditAdminServiceImpl.java    -- 积分管理服务实现
└── model/
    ├── dto/
    │   ├── GenerateCdkDTO.java            -- 批量生成 CDK 请求
    │   └── AdjustCreditDTO.java           -- 管理员调整积分请求
    └── vo/
        ├── CdkCodeVO.java                 -- CDK 列表项
        ├── CdkDetailVO.java               -- CDK 详情（含使用者信息）
        └── CreditTransactionAdminVO.java  -- 积分流水（含用户名）
```

#### web 端（前台用户）

```
spring-backend/src/main/java/com/docpilot/web/
├── controller/
│   └── WebCreditController.java           -- 前台积分接口（需登录）
├── service/
│   ├── WebCreditService.java              -- 前台积分服务接口
│   └── impl/
│       └── WebCreditServiceImpl.java      -- 前台积分服务实现
└── model/
    ├── dto/
    │   └── ActivateCdkDTO.java            -- CDK 激活请求
    └── vo/
        ├── CreditBalanceVO.java           -- 积分余额
        └── CreditTransactionVO.java       -- 积分流水记录
```

### 3.2 MyBatis-Plus 配置更新

`application.yml` 中 `type-aliases-package` 需新增 domain/credit 的实体包：

```yaml
mybatis-plus:
  type-aliases-package: com.docpilot.admin.model.entity,com.docpilot.domain.user.model.entity,com.docpilot.domain.credit.model.entity
```

Mapper 扫描无需额外配置，`@Mapper` 注解 + Spring Boot 自动扫描即可覆盖 domain 包。

### 3.3 接口设计

#### 3.3.1 后台接口（admin）

**CDK 管理** — 路径前缀：`/api/admin/credit-center/cdk`

| 方法 | 路径 | operationId | 说明 |
|------|------|-------------|------|
| POST | `/generate` | `generateCdkCodes` | 批量生成 CDK |
| GET | `/` | `listCdkCodes` | CDK 列表（分页、筛选） |
| GET | `/{id}` | `getCdkDetail` | CDK 详情 |
| PATCH | `/{id}/revoke` | `revokeCdkCode` | 作废单个 CDK |
| PATCH | `/batch-revoke` | `batchRevokeCdkCodes` | 批量作废 CDK |

**积分流水** — 路径前缀：`/api/admin/credit-center/transactions`

| 方法 | 路径 | operationId | 说明 |
|------|------|-------------|------|
| GET | `/` | `listCreditTransactions` | 积分流水列表（分页，支持按用户/类型/来源筛选） |

**用户积分操作** — 路径前缀：`/api/admin/credit-center/users`

| 方法 | 路径 | operationId | 说明 |
|------|------|-------------|------|
| POST | `/{userId}/adjust` | `adjustUserCredit` | 管理员手动调整用户积分 |

**积分流水列表接口参数：**

```java
@GetMapping
@Operation(operationId = "listCreditTransactions", summary = "积分流水列表")
public R<Page<CreditTransactionAdminVO>> listCreditTransactions(
    @RequestParam(value = "pageNum", defaultValue = "1") Integer pageNum,
    @RequestParam(value = "pageSize", defaultValue = "10") Integer pageSize,
    @RequestParam(value = "userId", required = false) Long userId,
    @RequestParam(value = "username", required = false) String username,
    @RequestParam(value = "type", required = false) String type,
    @RequestParam(value = "source", required = false) String source
);
```

**CreditTransactionAdminVO：**

```java
@Data
@Schema(description = "积分流水（管理端）")
public class CreditTransactionAdminVO {

    @Schema(description = "流水ID")
    private Long id;

    @Schema(description = "用户ID")
    private Long userId;

    @Schema(description = "用户名")
    private String username;

    @Schema(description = "用户昵称")
    private String nickname;

    @Schema(description = "变动类型")
    private String type;

    @Schema(description = "变动数量")
    private Long amount;

    @Schema(description = "变动前余额")
    private Long balanceBefore;

    @Schema(description = "变动后余额")
    private Long balanceAfter;

    @Schema(description = "来源渠道")
    private String source;

    @Schema(description = "关联单号")
    private String referenceId;

    @Schema(description = "描述")
    private String description;

    @Schema(description = "操作人ID")
    private Long operatorId;

    @Schema(description = "操作人用户名")
    private String operatorName;

    @Schema(description = "创建时间")
    private LocalDateTime createTime;
}
```

> 管理端 VO 比前台 VO 多了 `username`、`nickname`、`operatorName` 字段，通过 LEFT JOIN `user_account` 和 `admin_user` 获取。

**GenerateCdkDTO：**

```java
@Data
@Schema(description = "批量生成CDK请求")
public class GenerateCdkDTO {

    @NotNull
    @Min(1)
    @Schema(description = "每张CDK的积分额度", example = "100")
    private Long credits;

    @NotNull
    @Min(1) @Max(500)
    @Schema(description = "生成数量", example = "10")
    private Integer count;

    @Schema(description = "备注", example = "内测用户发放")
    private String remark;
}
```

**AdjustCreditDTO：**

```java
@Data
@Schema(description = "管理员调整积分请求")
public class AdjustCreditDTO {

    @NotNull
    @Schema(description = "调整数量（正数增加，负数扣减）", example = "100")
    private Long amount;

    @NotBlank
    @Schema(description = "调整原因", example = "补偿用户反馈问题")
    private String reason;
}
```

#### 3.3.2 前台接口（web）

路径前缀：`/api/v1/credits`（需登录）

| 方法 | 路径 | operationId | 说明 |
|------|------|-------------|------|
| GET | `/balance` | `getCreditBalance` | 获取当前用户积分余额 |
| POST | `/activate` | `activateCdk` | 激活 CDK 充值积分 |
| GET | `/transactions` | `listMyTransactions` | 当前用户积分流水（分页） |

**ActivateCdkDTO：**

```java
@Data
@Schema(description = "CDK激活请求")
public class ActivateCdkDTO {

    @NotBlank
    @Schema(description = "CDK激活码", example = "DP-ABCD-EF23-GHKM")
    private String code;
}
```

**CreditBalanceVO：**

```java
@Data
@Schema(description = "积分余额")
public class CreditBalanceVO {

    @Schema(description = "当前可用积分")
    private Long balance;

    @Schema(description = "累计获得积分")
    private Long totalEarned;

    @Schema(description = "累计消费积分")
    private Long totalSpent;
}
```

### 3.4 核心业务逻辑

#### CDK 激活流程

```
1. 用户提交 CDK 码
2. 格式校验（去空格、转大写、去除分隔符）
3. 查询 cdk_code 表，校验：
   - CDK 存在且未删除
   - status = 'unused'
   - 如果 status = 'used' → "该激活码已被使用"
   - 如果 status = 'revoked' → "该激活码已失效"
   - 如果不存在 → "无效的激活码"
4. 开启事务：
   a. 更新 cdk_code：status → 'used', used_by, used_time
   b. 更新 user_credit：balance += credits, total_earned += credits
      （如果 user_credit 记录不存在则自动创建）
   c. 插入 credit_transaction 流水记录
5. 返回充值结果（充值积分数、当前余额）
```

#### CDK 作废流程

```
1. 管理员选择 CDK 进行作废
2. 校验 CDK 状态：
   - status = 'unused' → 直接作废（status → 'revoked'）
   - status = 'used' → 需要同时扣回用户积分（退款逻辑）：
     a. 查找 used_by 用户
     b. 扣减 user_credit.balance（如果余额不足则扣至 0）
     c. 插入 credit_transaction 退款流水
     d. 更新 cdk_code.status → 'revoked'
   - status = 'revoked' → 已作废，无需操作
```

#### 管理员调整积分

```
1. 管理员指定用户 ID 和调整数量（正/负）
2. 校验用户存在且未删除
3. 如果是扣减，校验余额是否充足
4. 开启事务：
   a. 更新 user_credit
   b. 插入 credit_transaction（source = 'admin', operator_id = 当前管理员 ID）
```

### 3.5 FrontUserVO 扩展

在 `FrontUserVO` 中新增积分字段，使前台用户列表可展示积分：

```java
@Schema(description = "用户积分余额")
private Long creditBalance;
```

对应 Service 层在查询用户列表时 LEFT JOIN `user_credit` 表获取余额。

### 3.6 Redis Key 扩展

在 `RedisKeys` 枚举中新增：

```java
WEB_USER_CREDIT("web:user:credit", "前台用户积分余额缓存");
```

用于缓存用户积分余额，避免每次请求都查库。缓存策略：
- 读取时优先取缓存，miss 则查库并写入缓存（TTL 5 分钟）
- 积分变动时主动删除缓存（下次读取时重建）

---

## 四、前端设计

### 4.1 前台（web-frontend）

#### 4.1.1 侧边栏积分展示

在 `WorkspaceSidebar.tsx` 的 `SidebarFooter` 区域，用户卡片上方增加积分栏：

```
┌──────────────────────────────┐
│  ✦ 1,280 积分   [↻] [+]     │  ← 新增积分栏
├──────────────────────────────┤
│  [头像] 用户名               │  ← 现有用户卡片
│         user@email.com  ⇅   │
└──────────────────────────────┘
```

- `↻` 刷新按钮：重新请求 `GET /api/v1/credits/balance` 刷新积分
- `+` 充值按钮：跳转到 `/workspace/recharge` 充值页面
- 积分数字格式化显示（千分位分隔）

#### 4.1.2 积分充值页面

新增页面 `web-frontend/src/pages/RechargePage.tsx`

路由：`/workspace/recharge`

```
┌──────────────────────────────────────────────┐
│                                              │
│              ✦ 积分充值                       │
│                                              │
│  ┌────────────────────────────────────────┐  │
│  │  当前余额                              │  │
│  │  ✦ 1,280                              │  │
│  └────────────────────────────────────────┘  │
│                                              │
│  ┌────────────────────────────────────────┐  │
│  │  输入激活码                             │  │
│  │  ┌──────────────────────────────────┐  │  │
│  │  │  DP-XXXX-XXXX-XXXX              │  │  │
│  │  └──────────────────────────────────┘  │  │
│  │                                        │  │
│  │  [       激活       ]                  │  │
│  │                                        │  │
│  │  激活码由管理员发放，输入后积分即时到账  │  │
│  └────────────────────────────────────────┘  │
│                                              │
│  ┌────────────────────────────────────────┐  │
│  │  最近充值记录                           │  │
│  │  ──────────────────────────────────    │  │
│  │  CDK充值  +100  2026-04-24 14:30      │  │
│  │  CDK充值  +500  2026-04-23 09:15      │  │
│  │  管理员调整  +50  2026-04-22 16:00    │  │
│  └────────────────────────────────────────┘  │
│                                              │
│  更多充值方式即将推出...                      │
│                                              │
└──────────────────────────────────────────────┘
```

交互细节：
- 输入框自动格式化：输入时自动插入 `-` 分隔符，转大写
- 激活成功后：显示成功提示（充值了多少积分），自动刷新余额和充值记录
- 激活失败后：显示具体错误信息（已使用 / 已失效 / 无效）
- 下方展示最近 5 条充值类型的积分流水

#### 4.1.3 路由注册

```typescript
// web-frontend/src/router.tsx
{
  path: '/workspace',
  element: <WorkspaceLayout />,
  children: [
    { index: true, element: <WorkspaceHomePage /> },
    { path: 'profile', element: <ProfilePage /> },
    { path: 'recharge', element: <RechargePage /> },   // 新增
  ],
}
```

### 4.2 后台（admin-frontend）

#### 4.2.1 积分中心 — CDK 管理页面

新增页面 `admin-frontend/src/pages/business/CreditCdkManagement.tsx`

路由：`/business/credit`

```
┌──────────────────────────────────────────────────────────────┐
│  CDK 管理                                        [+ 生成CDK] │
│  管理CDK激活码的生成与作废                                     │
│  ─────────────────────────────────────────────────────────── │
│  搜索: [CDK码/批次号________]  状态: [全部 ▾]  额度: [全部 ▾] │
│  ─────────────────────────────────────────────────────────── │
│  │ CDK码              │ 额度 │ 状态   │ 批次号  │ 使用者     │
│  │                    │      │        │         │            │
│  │ DP-ABCD-EF23-GHKM │ 100  │ 未使用 │ B202404 │ —          │
│  │ DP-XYZW-KL89-MNPQ │ 500  │ 已使用 │ B202404 │ alice      │
│  │ DP-QRST-UV67-WXYZ │ 100  │ 已作废 │ B202403 │ —          │
│  │                    │      │        │         │            │
│  │ 操作: [作废]                                              │
│  ─────────────────────────────────────────────────────────── │
│  共 156 条  < 1 2 3 ... 16 >                                 │
└──────────────────────────────────────────────────────────────┘
```

**生成 CDK 对话框：**

```
┌─────────────────────────────────┐
│  生成 CDK 激活码                 │
│                                 │
│  积分额度 *                      │
│  [________] 积分                 │
│                                 │
│  生成数量 *                      │
│  [________] 张（最多500）        │
│                                 │
│  备注                            │
│  [________________________]     │
│                                 │
│  [取消]           [确认生成]     │
└─────────────────────────────────┘
```

生成成功后展示结果：
- 显示批次号
- 提供"复制全部 CDK"按钮（将所有 CDK 码复制到剪贴板，每行一个）
- 提供"导出 CSV"按钮

**作废 CDK 对话框（已使用的 CDK）：**

```
┌─────────────────────────────────┐
│  ⚠ 作废已使用的 CDK              │
│                                 │
│  该 CDK 已被用户 alice 使用，    │
│  作废后将扣回该用户 100 积分。    │
│                                 │
│  当前用户余额: 350 积分          │
│  扣回后余额: 250 积分            │
│                                 │
│  [取消]           [确认作废]     │
└─────────────────────────────────┘
```

#### 4.2.2 积分中心 — 积分流水页面

新增页面 `admin-frontend/src/pages/business/CreditTransactions.tsx`

路由：`/business/credit-transactions`

这是一个独立页面，支持从前台用户表点击积分跳转过来（URL 带 `?userId=xxx`）。

```
┌──────────────────────────────────────────────────────────────────────┐
│  积分流水                                                            │
│  查看所有用户的积分变动记录                                            │
│  ─────────────────────────────────────────────────────────────────── │
│  用户: [用户名________]  类型: [全部 ▾]  来源: [全部 ▾]  [搜索] [重置]│
│  ─────────────────────────────────────────────────────────────────── │
│  │ 用户     │ 类型   │ 数量  │ 变动前 │ 变动后 │ 来源 │ 描述   │ 时间│
│  │          │        │       │        │        │      │        │     │
│  │ alice    │ 充值   │ +100  │ 200    │ 300    │ CDK  │ CDK充值│ ... │
│  │ bob      │ 消费   │ -50   │ 500    │ 450    │ 系统 │ 文档解析│ ... │
│  │ alice    │ 退款   │ +100  │ 300    │ 400    │ CDK  │ CDK作废│ ... │
│  │ charlie  │ 调整   │ +200  │ 0      │ 200    │ 管理 │ 内测补偿│ ... │
│  │          │        │       │        │        │      │        │     │
│  ─────────────────────────────────────────────────────────────────── │
│  共 1,234 条  < 1 2 3 ... 124 >                                      │
└──────────────────────────────────────────────────────────────────────┘
```

**筛选功能：**
- **用户筛选**：输入用户名模糊搜索，或通过 URL 参数 `?userId=123` 预填（从前台用户表跳转时自动带入）
- **类型筛选**：下拉选择 全部 / 充值 / 消费 / 退款 / 管理员调整
- **来源筛选**：下拉选择 全部 / CDK / Stripe / 管理员 / 系统
- **重置按钮**：清空所有筛选条件

**表格特性：**
- 数量列：正数绿色 `+100`，负数红色 `-50`
- 类型列：Badge 样式区分（充值=绿色、消费=蓝色、退款=橙色、调整=紫色）
- 来源列：Badge 样式区分
- 按创建时间倒序排列（最新的在最前面）

#### 4.2.3 前台用户列表扩展

在 `FrontUserManagement.tsx` 的表格中，在"第三方绑定"列后新增"积分余额"列：

```
│ ... │ 第三方绑定 │ 积分余额 │ 状态 │ 最后登录 │ 操作 │
│     │ GitHub    │ 1,280 ↗ │ 正常 │ ...     │ ...  │
```

- 积分数字可点击，点击后跳转到积分流水页面并自动按该用户筛选：
  `navigate('/business/credit-transactions?userId=' + user.id)`
- 数据来源：`FrontUserVO` 新增的 `creditBalance` 字段

#### 4.2.4 路由注册

```typescript
// admin-frontend/src/routes.tsx
import CreditCdkManagement from "@/pages/business/CreditCdkManagement"
import CreditTransactions from "@/pages/business/CreditTransactions"

// 在 appRoutes 中新增：
{ path: "/business/credit", title: "CDK管理", icon: "Ticket", element: <CreditCdkManagement /> },
{ path: "/business/credit-transactions", title: "积分流水", icon: "ArrowLeftRight", element: <CreditTransactions /> },
```

---

## 五、安全考量

| 风险点 | 应对措施 |
|--------|----------|
| CDK 暴力猜测 | CDK 有效字符 30^12 ≈ 5.3×10^17 种组合，暴力猜测不可行；接口增加频率限制 |
| CDK 激活并发 | 数据库唯一索引 + 事务保证同一 CDK 不会被重复激活 |
| 积分篡改 | 积分变动全部通过 Service 层事务操作，不暴露直接修改余额的接口 |
| 积分为负 | 扣减前校验余额，不允许余额为负 |
| CDK 泄露 | CDK 码在后台列表中部分遮掩显示（如 `DP-AB**-****-**KM`），仅详情页完整展示 |
| 管理员滥用 | 管理员调整积分必须填写原因，记录 operator_id，可审计追溯 |

---

## 六、实施步骤

### Phase 1：后端基础（本期）

1. **数据库迁移 V16**：创建 `user_credit`、`credit_transaction`、`cdk_code` 三张表
2. **Domain 层**：`domain/credit/` 下创建实体（`UserCredit`、`CreditTransaction`、`CdkCode`）和 Mapper
3. **更新 MyBatis-Plus 配置**：`type-aliases-package` 新增 `com.docpilot.domain.credit.model.entity`
4. **Web 端**：`WebCreditService` + `WebCreditController` — 查询余额、激活 CDK、查询流水
5. **Admin 端**：`CreditAdminService` + `CreditCdkController` + `CreditTransactionController` — 生成 CDK、CDK 列表、作废 CDK、积分流水、调整积分
6. **FrontUserVO 扩展**：新增 `creditBalance` 字段，Service 层 LEFT JOIN 查询
7. **RedisKeys 扩展**：新增 `WEB_USER_CREDIT`

### Phase 2：前端页面（本期）

1. **Web 前端**：
   - 侧边栏积分展示（`WorkspaceSidebar.tsx` 改造）
   - 充值页面（`RechargePage.tsx`）
   - 路由注册
2. **Admin 前端**：
   - CDK 管理页面（`CreditCdkManagement.tsx`）
   - 积分流水页面（`CreditTransactions.tsx`）— 独立页面，支持 URL 参数 `?userId=xxx` 预筛选
   - 前台用户列表新增积分列（可点击跳转到积分流水）
   - 路由注册
3. **API 生成**：用户运行 `npm run generate:api` 生成前端接口代码

### Phase 3：增强功能（后续）

- 积分消费接口（业务消费积分时调用）
- Stripe 支付渠道接入
- 积分有效期机制
- 积分统计仪表盘（后台 Dashboard 卡片）
- CDK 导出 CSV / Excel

---

## 七、环境变量

本期无新增环境变量。CDK 生成使用 `SecureRandom`，无需外部配置。
