# 项目文档中心

本目录（`docs/`）存放项目所有技术文档。新增文档前请先阅读本文件，了解命名规范和分类规则。

---

## 文档编写规范

### 命名规则

所有文档以 **`{类型前缀}_{模块}_{描述}.md`** 格式命名，全大写下划线分隔。

| 前缀 | 用途 | 命名示例 |
|------|------|----------|
| `SYSTEM_` | 系统功能总结/现状描述 | `SYSTEM_RBAC_SUMMARY.md` |
| `UPDATE_` | 功能升级/变更规划 | `UPDATE_NOTICE_AUTH_UPGRADE.md` |
| `DESIGN_` | 架构设计/技术方案 | `DESIGN_DATABASE_SCHEMA.md` |
| `GUIDE_` | 操作指南/部署手册 | `GUIDE_DEPLOYMENT.md` |
| `API_` | 接口文档/协议说明 | `API_AUTH_ENDPOINTS.md` |
| `TROUBLESHOOT_` | 故障排查/问题记录 | `TROUBLESHOOT_JWT_TOKEN_ISSUES.md` |

### 新建文档流程

1. **先判断类型** — 根据文档目的选择上表中的前缀
2. **检查是否已有同类文档** — 查看下方目录索引，避免重复
3. **按命名规则创建文件** — 放入 `docs/` 目录
4. **更新本文件的目录索引** — 在对应分类的一级标题下添加条目

### 文档内容规范

- 文档开头必须有一级标题，简明扼要说明文档主题
- 写明 **创建日期** 和 **最后更新日期**
- 涉及代码变更的文档需标注 **影响范围**（哪些模块/文件）
- 使用中文撰写，代码/命令/路径保持英文原样
- 保持文档与代码同步，代码变更后及时更新对应文档

---

## SYSTEM — 系统功能总结

> 描述系统各模块的现状、功能范围、数据模型等。

- [SYSTEM_ARCHITECTURE_AND_CONVENTIONS.md](./SYSTEM_ARCHITECTURE_AND_CONVENTIONS.md) — 系统架构与代码规范总览：前后端技术栈、分层架构、编码约定、协作流程
- [SYSTEM_MENU_MANAGEMENT.md](./SYSTEM_MENU_MANAGEMENT.md) — 菜单管理系统：树形菜单设计、角色关联、动画渲染、开发者模式
- [SYSTEM_RBAC_PERMISSION.md](./SYSTEM_RBAC_PERMISSION.md) — RBAC 权限管理：三层权限模型、数据模型、鉴权流程、权限同步、超级管理员特权
- [SYSTEM_LOGGING_AND_AUDIT.md](./SYSTEM_LOGGING_AND_AUDIT.md) — 日志与审计体系：API 请求日志、登录日志、操作审计、异常日志、异步写入、自动清理
- [SYSTEM_AUTH_AND_SECURITY.md](./SYSTEM_AUTH_AND_SECURITY.md) — 认证与安全体系：JWT 双 Token、登录/登出/刷新流程、安全过滤器链、在线用户管理、Redis Key 设计
- [SYSTEM_EXCEPTION_HANDLING.md](./SYSTEM_EXCEPTION_HANDLING.md) — 异常处理体系：全局异常处理器、统一响应格式、BusinessException、安全原则、前端错误处理
- [SYSTEM_NOTICE_AND_NOTIFICATION.md](./SYSTEM_NOTICE_AND_NOTIFICATION.md) — 通知公告系统：草稿/发布/撤回生命周期、多场景前端消费、偏好设置集成
- [SYSTEM_MONITORING_AND_DASHBOARD.md](./SYSTEM_MONITORING_AND_DASHBOARD.md) — 监控与仪表盘：系统监控、仪表盘统计、在线用户管理
- [SYSTEM_FILE_MANAGEMENT.md](./SYSTEM_FILE_MANAGEMENT.md) — 文件管理系统：MinIO 存储策略、presigned URL、回收站、孤儿检测、文件生命周期
- [SYSTEM_TASK_SCHEDULER.md](./SYSTEM_TASK_SCHEDULER.md) — 定时任务调度：动态 Cron、统一执行入口、执行日志、任务注册与扩展

---

## UPDATE — 功能升级/变更

> 记录功能升级的规划、变更内容、迁移方案等。

- [UPDATE_ADMIN_API_METHOD_AND_PATH_NORMALIZATION.md](./UPDATE_ADMIN_API_METHOD_AND_PATH_NORMALIZATION.md) — admin 后端接口规范整改方案：仅处理 `/api/admin/**`，分模块推进 GET/POST 收敛、移除路径参数、细粒度 commit 与 generate/sync 协作流程
- [UPDATE_NOTIFICATION_AND_MONITOR_SYSTEM.md](./UPDATE_NOTIFICATION_AND_MONITOR_SYSTEM.md) — 通知公告及系统监控功能：后端接口设计、前端页面规划、实施步骤
- [UPDATE_MINIO_FILE_STORAGE.md](./UPDATE_MINIO_FILE_STORAGE.md) — MinIO 对象存储集成：文件上传、头像管理、桶存储后台管理
- [UPDATE_FRONTEND_PREFERENCES.md](./UPDATE_FRONTEND_PREFERENCES.md) — 前端偏好设置：主题/通知/布局偏好、通知已读管理

---

## DESIGN — 架构设计

> 技术方案、数据库设计、系统架构等设计类文档。

- [DESIGN_BACKEND_MIDDLEWARE_REFACTOR.md](./DESIGN_BACKEND_MIDDLEWARE_REFACTOR.md) — 后端中间件重构：异常处理、日志优化、JWT 性能、安全白名单统一
- [DESIGN_LOGGING_SYSTEM_IMPLEMENTATION.md](./DESIGN_LOGGING_SYSTEM_IMPLEMENTATION.md) — 日志体系实现方案：API 日志、操作审计、异常日志、异步基础设施
- [DESIGN_ONLINE_USER_SESSION_MANAGEMENT.md](./DESIGN_ONLINE_USER_SESSION_MANAGEMENT.md) — 在线用户会话管理：Refresh 心跳检测、强制下线、Redis 会话存储
- [DESIGN_SYSTEM_CONFIG.md](./DESIGN_SYSTEM_CONFIG.md) — 系统设置功能：KV 配置表、站点品牌/安全策略/外观设置、公开配置接口
- [DESIGN_FASTAPI_REWRITE_FEASIBILITY.md](./DESIGN_FASTAPI_REWRITE_FEASIBILITY.md) — FastAPI 重构可行性分析：技术栈映射、模块迁移复杂度、工作量估算
- [DESIGN_FILE_CENTER_AND_TASK_SCHEDULER.md](./DESIGN_FILE_CENTER_AND_TASK_SCHEDULER.md) — 文件中心+调度中心：回收站、孤儿文件检测、定时任务、执行日志
- [DESIGN_WEB_LOGIN_REGISTER_BACKEND.md](./DESIGN_WEB_LOGIN_REGISTER_BACKEND.md) — 前台登录注册后端方案：接口边界、数据迁移、JWT 隔离、前台鉴权链路与实施顺序
- [DESIGN_BACKEND_INFRA_COMMON_EXTRACTION.md](./DESIGN_BACKEND_INFRA_COMMON_EXTRACTION.md) — 后端基础设施抽取分析：评估 admin 配置/工具中哪些应迁移到 infra 或 common
- [DESIGN_SUPABASE_OAUTH_INTEGRATION.md](./DESIGN_SUPABASE_OAUTH_INTEGRATION.md) — Supabase OAuth 集成方案：GitHub/Google 第三方登录、Supabase 做中转代理、用户数据自管、无密码账户策略
- [DESIGN_CREDIT_SYSTEM.md](./DESIGN_CREDIT_SYSTEM.md) — 积分系统与CDK激活码：积分充值/消费/退款、CDK批量生成与作废、前后台积分管理
- [DESIGN_ADMIN_AGENT_DEBUG_CONSOLE.md](./DESIGN_ADMIN_AGENT_DEBUG_CONSOLE.md) — 后台 Agent 调试台集成方案：Hermes 代理、会话持久化、左侧抽屉式会话栏与 admin 页面接入
- [DESIGN_ADMIN_AGENT_MANAGEMENT.md](./DESIGN_ADMIN_AGENT_MANAGEMENT.md) — 后台 Agent 管理方案：Hermes Agent 实例管理、集群概览、API Key 加密存储与调试台实例选择改造
- [DESIGN_WEB_AGENT_WORKSPACE_MVP.md](./DESIGN_WEB_AGENT_WORKSPACE_MVP.md) — 前台 Agent 工作台 MVP 方案：用户会话工作区、文件上传下载、动态系统提示词与 Hermes 文件路径协议
- [DESIGN_LLM_MODEL_CENTER_AND_PLAYGROUND.md](./DESIGN_LLM_MODEL_CENTER_AND_PLAYGROUND.md) — Admin 端大模型管理与 Playground 方案：模型配置中心、协议抽象、自动发现与仅供后台使用的本地会话式聊天页
- [DESIGN_ADMIN_AGENT_RESPONSES_DASHBOARD_USAGE.md](./DESIGN_ADMIN_AGENT_RESPONSES_DASHBOARD_USAGE.md) — Admin Agent Responses 与 Dashboard 用量记录方案：`/v1/responses` 调试、response id、上下文查询与计费级 token 用量记录
- [DESIGN_ADMIN_AGENT_DETAIL_CONFIGURATION.md](./DESIGN_ADMIN_AGENT_DETAIL_CONFIGURATION.md) — Admin Agent 详细配置页方案：隐藏详情路由、Dashboard 后端代理、Hermes 日志/LLM/Skill/状态管理与模型费率字段

---

## GUIDE — 操作指南

> 部署手册、开发环境搭建、常用操作流程等。

- [GUIDE_DEVELOPMENT_WORKFLOW.md](./GUIDE_DEVELOPMENT_WORKFLOW.md) — 基础开发流程：从 Flyway 建表到实体/接口创建、API 生成、前端对接的完整步骤

---

## API — 接口文档

> 接口协议、数据格式、第三方集成等 API 相关文档。

- [API_HERMES_DASHBOARD.md](./API_HERMES_DASHBOARD.md) — Hermes Dashboard API 手册：鉴权、配置、日志、Skill、Gateway 状态与重启等管理接口说明

---

## TROUBLESHOOT — 故障排查

> 已知问题、排查思路、解决方案的记录。

（暂无文档）
