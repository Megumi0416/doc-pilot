# Doc Pilot

![Java 17](https://img.shields.io/badge/Java-17-437291?style=flat-square&logo=openjdk&logoColor=white)
![Spring Boot 3](https://img.shields.io/badge/Spring%20Boot-3-6DB33F?style=flat-square&logo=springboot&logoColor=white)
![React 18](https://img.shields.io/badge/React-18-149ECA?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-Frontend-646CFF?style=flat-square&logo=vite&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Hermes Agent](https://img.shields.io/badge/Hermes-Agent-111827?style=flat-square)
![License](https://img.shields.io/badge/License-PolyForm%20Noncommercial%201.0.0-F97316?style=flat-square)

Doc Pilot 是一个面向外部用户的智能文档处理平台，基于现有 Spring Boot + React 脚手架演进，聚焦 Word 文档的智能填写、修改、整理与结果生成。系统通过主业务服务编排任务，并以 Hermes Agent 作为远程执行器，结合 Word 解析 skill、Python 运行环境以及多类型资料解析能力，完成模板分析、字段识别、内容填充、结果归档和计费结算。

当前阶段项目优先保证填写内容的正确性和字段映射准确性，不以高保真 Office 在线编辑为首要目标。

在线演示：`https://docx.wqysb.xyz`

仓库地址：`https://gitee.com/se2023/doc-pilot.git`


> 许可说明：本项目公开源码，但禁止商用；当前采用 `PolyForm Noncommercial 1.0.0`。

## 项目目标

1. 提供一个可在线使用的智能文档处理平台，支持上传目标 Word、模板 Word 和辅助资料，并自动完成填写与生成任务。
2. 降低重复、机械、枯燥的文档处理成本，提升用户文档生产效率。
3. 通过流程图或阶段节点展示 Agent 执行过程，提升透明度与可理解性。
4. 建立 SaaS 基础能力，包括注册登录、额度购买、消耗计费、任务记录和文件管理。
5. 以“填写正确、映射准确”为优先级，复杂排版和样式复刻仅做有限支持。
6. 建立可扩展的 Agent 接入与技能管理机制，支持后续模型替换、技能更新和服务扩展。

## 目标用户

平台主要服务于存在大量文档填写、修改、整理需求的外部用户，包括但不限于学生、教师、行政人员、项目申报人员、商务人员和投标编写人员。

这类用户普遍具备以下特征：

- 希望减少重复手工填写工作，对处理效率较为敏感。
- 更偏好“上传文件 + 输入要求 + 等待结果”的低门槛交互方式。
- 更关注内容填写是否正确，而不是专业排版编辑能力。
- 希望看到系统当前处理阶段，获得一定的过程可见性。
- 需要保留历史记录、下载结果文件，并基于已有结果继续修改。
- 对费用较为敏感，需要清晰的额度、消耗和结算展示。

## 核心业务流程

1. 用户完成注册或登录，支持第三方 OAuth 登录。
2. 用户上传目标 Word 文档，并按需上传模板文档与辅助资料。
3. 用户输入处理要求或补充说明，发起文档处理任务。
4. 主业务服务完成身份、额度、文件和任务参数校验，并生成任务记录。
5. 主业务服务通过统一任务协议调用 Hermes Agent 执行文档分析与填充。
6. Hermes Agent 调用 Word 解析 skill、Python 能力及其他相关技能处理输入资料，并流式返回阶段事件。
7. 主服务将过程事件转发给前端，以流程图或阶段节点方式展示进度。
8. Agent 返回结果文档和实际模型消耗后，主服务完成结果归档、费用结算和状态收敛。
9. 用户可在线预览、下载结果文档，并在已有结果基础上继续提出修改要求。
10. 系统保存任务记录、文件记录和消费记录，供用户后续查询。
11. 管理员在管理端配置模型供应商、主备策略以及技能包开关和更新。

## 核心功能范围

### 用户侧能力

- 支持注册、登录和第三方 OAuth 登录。
- 支持上传目标 Word、模板 Word 以及 PDF、Excel、图片、纯文本、JSON 等辅助资料。
- 支持发起文档处理任务，并填写自然语言补充要求。
- 支持查看任务进度、历史任务、文件记录、消费记录。
- 支持在线预览、下载结果文件，以及在历史结果上发起二次修改。

### 文档处理能力

- 基于模板完成 Word 文档分析、字段识别、字段映射和内容填充。
- 融合多类型辅助资料，为文档填写提供上下文支撑。
- 通过 Hermes Agent 远程执行任务，主服务负责业务编排、状态流转与计费管理。
- 对任务执行过程进行可视化展示，而不仅仅返回最终结果。
- 仅对成功完成的任务进行结算，失败任务不扣费。

### 管理侧能力

- 管理模型供应商配置。
- 管理主备模型策略。
- 管理技能包开关、更新与替换。
- 支撑用户、任务、文件、消费等运营性管理能力的持续扩展。

## 关键约束

1. 当前阶段以 Word 文档智能填写与修改为主，不以高保真在线 Office 编辑为重点。
2. 优先保证填写内容正确性和字段映射准确性，对复杂排版和样式复刻仅做有限支持。
3. Hermes Agent 为独立执行单元，生产环境以 API Call 作为标准接入路径，而非本地命令行。
4. 当前主要实现用户级数据隔离，不面向重型多租户企业协作场景。
5. 任务计费按实际消耗结算，仅对成功任务收费。
6. 管理端当前聚焦模型配置、主备策略和技能包管理，不引入复杂技能编排体系。
7. 平台依赖 OAuth、支付服务和模型供应商接口，系统可用性会受到外部服务影响。
8. 在线能力聚焦预览与结果生成，不要求实现完整所见即所得编辑器。

## 非功能要求

### 可靠性

- 稳定处理上传、任务创建、任务执行、结果归档和结算等核心流程。
- 对 Agent 异常、网络波动和第三方服务失败具备状态记录与错误反馈能力。
- 关键业务数据需要持久化保存，并支持基础异常恢复与错误追踪。

### 安全性

- 必须实现用户级文件隔离，不同用户之间的数据不可互通。
- 所有预览、下载、历史查询操作都需要经过服务端权限校验。
- 妥善保护用户文档、账号信息、支付记录和第三方服务密钥。
- Hermes Agent 仅获取当前任务所需的授权文件和输入数据。

### 可维护性与可扩展性

- 主业务服务与 Agent 执行服务保持解耦，便于后续替换 Hermes 或扩展其他执行引擎。
- 文件管理、任务管理、计费管理、Agent 接入层保持清晰边界。
- 支持后续扩展更多文档类型、更多辅助输入类型、更多模型供应商和技能包。
- 任务输入输出协议尽量通用，适配未来更多文档处理场景。

### 可用性与易用性

- 界面清晰直观，降低普通用户使用门槛。
- 上传、发起任务、查看流程、预览结果、继续修改和下载文件等操作路径尽量简洁。
- 额度、消耗和结算展示应清晰透明。

## 技术架构

### 主业务服务

- 使用 `Spring Boot 3 + Java 17` 构建核心业务服务。
- 负责用户认证、任务编排、文件元数据管理、结果归档、计费结算和管理后台能力。
- 使用 `PostgreSQL` 持久化业务数据，使用 `MyBatis-Plus` 实现数据访问。

### 前端应用

- 使用 `React 18 + TypeScript + Vite` 构建页面。
- 基于 `shadcn/ui + Tailwind CSS` 搭建界面能力。
- 通过 `Orval` 基于 OpenAPI 生成前端 API 调用代码。

### Agent 执行层

- 使用 Hermes Agent 作为远程任务执行器。
- Agent 运行环境需具备 Python 解释器及相关文档解析、文件处理依赖。
- 通过标准 API 协议与主服务解耦，负责文档理解、字段填充、结果生成和过程事件输出。

### 第三方集成

- `Supabase`：OAuth 登录注册。
- `Stripe`：充值、额度购买与支付回调。
- 对象存储：保存用户原始文件、结果文件和预览文件。
- 模型供应商接口：提供智能处理能力。

## 运行环境

### 硬件环境

- 服务器需具备稳定的计算、存储与网络能力，用于承载业务服务、前端服务、数据库、对象存储接入和 Agent 调度。
- Hermes Agent 建议运行在 Docker 容器中，便于隔离执行与后续扩容。
- 如文档处理任务依赖较强推理能力，可按业务规模配置 GPU 服务器或接入外部模型服务。
- 平台需具备对象存储能力，并具备稳定公网访问条件，以支持 OAuth、支付和模型接口调用。

### 软件环境

- Java 17+
- Maven 3.9+
- Node.js 18+
- PostgreSQL 14+
- Redis 6+
- MinIO 或其他兼容对象存储
- Python 运行环境及 Hermes Agent 所需依赖

## 项目结构

```text
doc-pilot/
├── spring-backend/       # Spring Boot 后端，承载业务服务与管理能力
├── admin-frontend/      # React 前端，承载管理端与业务端页面扩展
├── docs/                # 项目文档
├── QUICK_START.md       # 快速上手说明
├── AGENTS.md            # Codex 协作开发规范
└── README.md
```

## 快速开始

### 1. 准备环境

- 安装 Java、Maven、Node.js、PostgreSQL、Redis。
- 准备对象存储服务。
- 准备 Hermes Agent 运行环境，以及后续需要接入的 Supabase、Stripe 和模型供应商配置。

### 2. 初始化数据库

项目根目录提供了初始化脚本 `init.sql`，可先创建数据库后导入初始化数据。

```bash
psql -U postgres -d your_database -f init.sql
```

### 3. 启动后端

```bash
cd spring-backend
```

复制配置模板：

```powershell
Copy-Item src/main/resources/application-template.yml src/main/resources/application-dev.yml
```

填写 `src/main/resources/application-dev.yml` 中的数据库、Redis、对象存储及其他环境配置后启动：

```bash
mvn spring-boot:run -Dspring-boot.run.profiles=dev
```

默认管理员账号：`admin` / `admin123`

### 4. 启动前端

```bash
cd admin-frontend
npm install
npm run dev
```

默认访问地址：`http://localhost:3000`

### 5. API 文档

后端启动后可访问：

`http://localhost:8080/swagger-ui.html`

## 开发协作约定

### 后端先行，API 生成驱动前端

1. 后端先补齐 Controller、Service、DTO、VO，并确保字段具备 `@Schema` 注解。
2. Controller 方法必须显式定义 `operationId`。
3. 后端完成后先执行 `mvn compile` 验证。
4. 前端通过 `src/api/generated/` 中的 generated endpoint 函数完成对接。
5. 生成 API 使用 `npm run generate:api`，该步骤由用户在后端接口准备完成后执行。

### 前端路由

- 所有受保护页面统一在 `admin-frontend/src/routes.tsx` 的 `appRoutes` 中注册。
- 新增页面后，只需补充一条路由配置，即可同步影响路由注册与开发者模式菜单。

### 审计与删除约定

- 所有 CUD 类 Service 方法需要按业务类型补充 `@OperationLog`。
- 逻辑删除统一使用 MyBatis-Plus 的 `delete` 系列方法，不直接手动更新 `isDeleted` 字段。

## 文档入口

- 快速启动参考 [QUICK_START.md](./QUICK_START.md)
- 项目文档索引参考 [docs/README.md](./docs/README.md)
- AI 协作规范参考 [AGENTS.md](./AGENTS.md)

## License

本项目采用 [PolyForm Noncommercial 1.0.0](./LICENSE)。

- 允许查看、学习、研究、测试和非商业使用
- 禁止将本项目或其衍生版本用于商业用途
- 如需商业授权，请联系项目维护者另行授权
