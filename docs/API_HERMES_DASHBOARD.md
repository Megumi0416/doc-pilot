# Hermes Dashboard API 手册

创建日期：2026-05-07
最后更新：2026-05-07
影响范围：`docs/`、`spring-backend/`、`admin-frontend/`、Hermes Dashboard 接入

本文只讨论 Dashboard 自己的后端接口，也就是 `hermes_cli/web_server.py` 暴露的 FastAPI 服务。它和 OpenAI-compatible Gateway API server 是两个不同的 API 面：

- Dashboard 后端：`/api/config`、`/api/env`、`/api/skills`、`/api/logs`、`/api/gateway/restart` 等管理接口。
- Gateway API server：`/v1/chat/completions`、`/v1/responses`、`/v1/models`、`/health` 等对话/兼容接口，实现在 `gateway/platforms/api_server.py`。

如果 Dashboard 和 Hermes gateway 分别跑在两个容器中，Dashboard 的管理数据主要来自共享的 `HERMES_HOME` 目录，例如 `config.yaml`、`.env`、`state.db`、`logs/`、`skills/`。Dashboard 不会把 skill/config/env 管理请求转发给 `/v1/*` gateway。跨容器的 gateway 状态探测只通过 `GATEWAY_HEALTH_URL` 请求 gateway 的 `/health/detailed` 或 `/health`。

## 鉴权模型

Dashboard 有两层鉴权：

| 范围 | 机制 | 说明 |
| --- | --- | --- |
| 浏览器登录 | `GET /auth/login`、`POST /auth/login` | 登录口令复用 `API_SERVER_KEY`，成功后写 dashboard auth cookie |
| REST API | `X-Hermes-Session-Token`、Bearer session token、Bearer `API_SERVER_KEY` 或 dashboard cookie | `/api/*` 默认需要鉴权 |
| WebSocket | query `token`、Bearer/API key 或 cookie | `/api/pty`、`/api/ws`、`/api/pub`、`/api/events` 使用 |

公开只读白名单：

| API | 说明 |
| --- | --- |
| `GET /api/status` | Dashboard/gateway 状态 |
| `GET /api/config/defaults` | 默认配置 |
| `GET /api/config/schema` | 表单 schema |
| `GET /api/model/info` | 当前模型信息 |
| `GET /api/dashboard/themes` | dashboard 主题列表 |
| `GET /api/dashboard/plugins` | dashboard 插件列表 |
| `GET /api/dashboard/plugins/rescan` | 重新扫描 dashboard 插件 |

另外，`/api/plugins/*` 在中间件里被排除出默认 token 校验，插件 API 是否自行鉴权取决于插件自己的 router 实现。

## Dashboard 路由总表

| API | Body / Query | 读写对象 | 作用 | 生效边界 |
| --- | --- | --- | --- | --- |
| `GET /auth/login` | `next` | dashboard cookie | 登录页 | 只影响浏览器访问 |
| `POST /auth/login` | form: `token`, `next` | `API_SERVER_KEY`、cookie | 校验 dashboard 登录 token | 不影响 agent |
| `POST /auth/logout` | 无 | cookie | 清理登录态 | 不影响 agent |
| `GET /api/status` | 无 | runtime status、SessionDB、config/env path | 返回版本、`HERMES_HOME`、gateway 状态、active sessions | 只读 |
| `POST /api/gateway/restart` | 无 | 子进程、`logs/gateway-restart.log` | 后台执行 `hermes gateway restart` | 用于重载 gateway 进程级配置 |
| `POST /api/hermes/update` | 无 | 子进程、`logs/hermes-update.log` | 后台执行 `hermes update` | 更新代码/安装，通常还要重启 |
| `GET /api/actions/{name}/status` | `lines` | action log + 进程句柄 | 查询 restart/update 后台任务状态 | 只读 |
| `GET /api/sessions` | `limit`, `offset` | `state.db` | 分页列出 session | 只读 |
| `GET /api/sessions/search` | `q`, `limit` | `state.db` FTS5 | 搜索历史消息 | 只读 |
| `GET /api/sessions/{session_id}` | path | `state.db` | 读取 session 元数据 | 只读 |
| `GET /api/sessions/{session_id}/messages` | path | `state.db` | 读取 session messages | 只读 |
| `DELETE /api/sessions/{session_id}` | path | `state.db` | 删除 session | 删除历史，不中断运行中的 agent |
| `GET /api/config` | 无 | `config.yaml` + defaults | 返回合并配置，并做 web 规范化 | 只读 |
| `PUT /api/config` | `{config}` | `config.yaml` | 保存 dashboard 表单配置 | 新 agent/新请求读取，运行中 agent 不热替换 |
| `GET /api/config/defaults` | 无 | `DEFAULT_CONFIG` | 返回默认配置对象 | 只读 |
| `GET /api/config/schema` | 无 | `DEFAULT_CONFIG` + overrides | 返回 dashboard 表单 schema | 只读 |
| `GET /api/config/raw` | 无 | `config.yaml` | 返回原始 YAML 文本 | 只读 |
| `PUT /api/config/raw` | `{yaml_text}` | `config.yaml` | 保存原始 YAML | 新 agent/新请求读取；部分进程级配置需重启 |
| `GET /api/model/info` | 无 | config + model metadata | 返回当前模型、provider、上下文窗口、能力 | 只读 |
| `GET /api/env` | 无 | `.env`、`OPTIONAL_ENV_VARS` | 列出 env/API key 脱敏状态 | 只读 |
| `PUT /api/env` | `{key,value}` | `.env` + dashboard `os.environ` | 设置 API key/env | dashboard 进程立即有值；gateway 通常需重启 |
| `DELETE /api/env` | `{key}` | `.env` + dashboard `os.environ` | 删除 env | gateway 通常需重启 |
| `POST /api/env/reveal` | `{key}` | `.env` | 返回明文 env 值 | 有 token、频率限制、审计日志 |
| `GET /api/providers/oauth` | 无 | OAuth files、credential pool、env | 列出 OAuth provider 登录状态 | 只读 |
| `DELETE /api/providers/oauth/{provider_id}` | path | OAuth files、credential pool | 断开 provider OAuth | 新 agent 读取，运行中 agent 不变 |
| `POST /api/providers/oauth/{provider_id}/start` | path | in-memory OAuth session + provider endpoint | 启动 PKCE/device-code flow | token-protected |
| `POST /api/providers/oauth/{provider_id}/submit` | `{session_id,code}` | provider token endpoint + auth files | 提交 PKCE code | Anthropic PKCE 用 |
| `GET /api/providers/oauth/{provider_id}/poll/{session_id}` | path | in-memory OAuth session | 轮询 device-code 状态 | 只读 |
| `DELETE /api/providers/oauth/sessions/{session_id}` | path | in-memory OAuth session | 取消 OAuth 登录 session | 不影响已有 token |
| `GET /api/logs` | `file`, `lines`, `level`, `component`, `search` | `HERMES_HOME/logs/*.log` | 读取日志尾部并过滤 | 只读 |
| `GET /api/cron/jobs` | 无 | cron jobs store | 列出 cron jobs | 只读 |
| `GET /api/cron/jobs/{job_id}` | path | cron jobs store | 查询 job | 只读 |
| `POST /api/cron/jobs` | `{prompt,schedule,name,deliver}` | cron jobs store | 创建 job | scheduler 读到后生效 |
| `PUT /api/cron/jobs/{job_id}` | `{updates}` | cron jobs store | 更新 job | scheduler 读到后生效 |
| `POST /api/cron/jobs/{job_id}/pause` | path | cron jobs store | 暂停 job | 写入后生效 |
| `POST /api/cron/jobs/{job_id}/resume` | path | cron jobs store | 恢复 job | 写入后生效 |
| `POST /api/cron/jobs/{job_id}/trigger` | path | cron jobs store | 手动触发 job | 不同步返回 agent 输出 |
| `DELETE /api/cron/jobs/{job_id}` | path | cron jobs store | 删除 job | 写入后生效 |
| `GET /api/skills` | 无 | skill dirs + `config.yaml` | 扫描 skills，并标记 enabled | 只读 |
| `PUT /api/skills/toggle` | `{name,enabled}` | `config.yaml.skills.disabled` | 开关 skill | 新 system prompt / 新 agent 生效 |
| `GET /api/tools/toolsets` | 无 | config + `toolsets.py` | 列出 CLI 平台 toolsets | 只读；当前 dashboard 没有 toggle 接口 |
| `GET /api/analytics/usage` | `days` | `state.db` + insights | token/cost/skill usage 统计 | 只读 |
| `WS /api/pty` | query: `token`, `resume`, `channel` | PTY child process | 启动并桥接真实 `hermes --tui` | Chat tab 用 |
| `WS /api/ws` | token/cookie | TUI JSON-RPC gateway | Chat sidebar 结构化状态 | Chat tab 用 |
| `WS /api/pub` | `token`, `channel` | event channel | PTY 子进程向 dashboard 发布事件 | loopback-only |
| `WS /api/events` | `token`, `channel` | event channel | Browser sidebar 订阅事件 | loopback-only |
| `GET /api/dashboard/themes` | 无 | built-in themes + `dashboard-themes/*.yaml` | 列出主题和 active | 只影响 dashboard UI |
| `PUT /api/dashboard/theme` | `{name}` | `config.yaml.dashboard.theme` | 设置 dashboard 主题 | dashboard 前端生效 |
| `GET /api/dashboard/plugins` | 无 | plugin manifests | 列出 dashboard 插件 | 只影响 dashboard UI |
| `GET /api/dashboard/plugins/rescan` | 无 | plugin manifests | 重新扫描 dashboard 插件 | 只影响 dashboard UI |
| `GET /dashboard-plugins/{plugin_name}/{file_path}` | path | plugin dashboard dir | 提供插件静态资源 | 防 path traversal |
| `/api/plugins/{plugin_name}/*` | 插件自定义 | plugin router | 插件声明 `api` 文件后挂载的自定义 API | 取决于插件实现 |

## 配置接口

Dashboard 配置页主要由四个接口组成：

| API | 返回/写入 | 说明 |
| --- | --- | --- |
| `GET /api/config` | 合并后的 config dict | 调用 `load_config()`，用 `DEFAULT_CONFIG` 深合并用户 `config.yaml`，并展开 `${ENV_VAR}` |
| `GET /api/config/defaults` | `DEFAULT_CONFIG` | 默认配置，注意不是 CLI 的 `load_cli_config()` 默认值 |
| `GET /api/config/schema` | `{fields, category_order}` | 从 `DEFAULT_CONFIG` 递归生成 dot-path 表单 schema |
| `PUT /api/config` | `{config}` | 保存 dashboard 表单配置到 `config.yaml` |
| `GET /api/config/raw` | `{yaml}` | 读取原始 `config.yaml` 文本 |
| `PUT /api/config/raw` | `{yaml_text}` | 校验 YAML 是 mapping 后保存 |

### 配置规范化

Hermes 的 `model` 在磁盘上可以是字符串，也可以是 dict：

```yaml
model: anthropic/claude-sonnet-4.6
```

```yaml
model:
  default: anthropic/claude-sonnet-4.6
  provider: anthropic
  base_url: ""
  api_mode: ""
  context_length: 200000
```

Dashboard 表单把 `model` 展示成扁平字符串，并额外提供虚拟字段 `model_context_length`。保存时 `_denormalize_config_from_web()` 会：

- 将 `model_context_length` 写回 `model.context_length`。
- 当 `model_context_length` 是 `0` 或空值时，移除 `model.context_length`，让运行时自动探测。
- 读取当前磁盘上的 `model` dict，尽量保留前端没有展示的 `provider`、`base_url`、`api_mode` 等子字段。

### Dashboard schema 字段结构

`GET /api/config/schema` 返回：

```json
{
  "fields": {
    "terminal.cwd": {
      "type": "string",
      "description": "Terminal → Cwd",
      "category": "terminal"
    }
  },
  "category_order": ["general", "agent", "terminal"]
}
```

字段类型由默认值推断：`boolean`、`number`、`list`、`object`、`string`。部分字段有手写 override：

| 字段 | 类型/选项 | 说明 |
| --- | --- | --- |
| `model` | string | 默认模型名 |
| `model_context_length` | number | 上下文窗口覆盖，`0` 表示自动探测 |
| `terminal.backend` | `local`、`docker`、`ssh`、`modal`、`daytona`、`singularity` | terminal 执行后端 |
| `terminal.modal_mode` | `sandbox`、`function` | Modal sandbox 模式 |
| `tts.provider` | `edge`、`elevenlabs`、`openai`、`neutts` | TTS provider |
| `stt.provider` | `local`、`openai`、`mistral` | STT provider |
| `display.skin` | `default`、`ares`、`mono`、`slate` | CLI/TUI skin |
| `dashboard.theme` | `default`、`midnight`、`ember`、`mono`、`cyberpunk`、`rose` | Web dashboard theme |
| `display.resume_display` | `minimal`、`full`、`off` | resume 历史展示方式 |
| `display.busy_input_mode` | `interrupt`、`queue` | agent 忙碌时的输入行为 |
| `memory.provider` | `builtin`、`honcho` | memory provider UI 选项 |
| `approvals.mode` | `ask`、`yolo`、`deny` | schema 里的选项；默认配置注释里仍可见 `manual`、`smart`、`off` 语义 |
| `context.engine` | `default`、`custom` | schema 里的选项；默认配置实际值是 `compressor` |
| `human_delay.mode` | `off`、`typing`、`fixed` | 模拟输入延迟 |
| `logging.level` | `DEBUG`、`INFO`、`WARNING`、`ERROR` | 日志级别 |
| `agent.service_tier` | 空、`auto`、`default`、`flex` | OpenAI/Anthropic service tier |
| `delegation.reasoning_effort` | 空、`low`、`medium`、`high` | subagent reasoning effort |

## 配置字段含义

下表按运行影响归纳。Dashboard 表单只覆盖 `DEFAULT_CONFIG` 递归生成出来的字段；不在 schema 中但运行时支持的字段，可以通过 raw YAML 或 CLI 改。

| 字段 | 含义 | 生效时机 |
| --- | --- | --- |
| `model` / `model.default` | 主 agent 使用的模型名 | API server 每次请求创建新 agent，通常下一次请求生效；已有 run 不变 |
| `model.provider` | provider slug，如 `openrouter`、`anthropic`、`openai-codex`、`nous`、`custom` | 新 agent 生效；Dashboard 表单通常不直接编辑 |
| `model.base_url` | OpenAI-compatible 自定义 endpoint | 新 agent 生效；常用 raw YAML/CLI 编辑 |
| `model.api_mode` | provider API 模式覆盖 | 新 agent 生效 |
| `model.context_length` / `model_context_length` | 上下文窗口覆盖；`0`/缺省表示自动探测 | 新 agent 初始化 compressor 时生效 |
| `providers` | 新格式 provider 配置字典 | provider/model 解析时读取 |
| `custom_providers` | 旧格式自定义 provider 列表 | 兼容读取；新配置建议用 `providers` |
| `fallback_providers` / `fallback_model` | 主 provider 失败时的 fallback 链 | 新 agent/provider resolution 生效 |
| `credential_pool_strategies` | credential pool/轮换策略 | credential resolution 时读取 |
| `toolsets` | CLI 默认 toolsets | CLI 新 agent 生效 |
| `platform_toolsets.<platform>` | 各 gateway platform 的 toolsets，例如 `api_server`、`telegram` | gateway 新 agent 生效；`/api/tools/toolsets` 只展示 CLI 平台 |
| `agent.max_turns` | 最大 tool-calling 轮数 | gateway 启动时桥接到 `HERMES_MAX_ITERATIONS`；API server 使用该 env，建议重启 gateway |
| `agent.gateway_timeout` | gateway agent idle timeout | gateway 启动时桥接到 env，建议重启 |
| `agent.restart_drain_timeout` | gateway stop/restart drain 秒数 | gateway restart 路径读取，建议重启后稳定生效 |
| `agent.api_max_retries` | Hermes 应用层 API retry 次数 | 新 agent 生效 |
| `agent.service_tier` | OpenAI/Anthropic service tier | 新 agent/新请求生效 |
| `agent.tool_use_enforcement` | 是否注入“必须使用工具”的系统提示 | 新 system prompt 生效 |
| `agent.system_prompt` | 额外 ephemeral system prompt overlay | 运行时实际读取；raw YAML/CLI 可改 |
| `agent.personalities` | `/personality` 可选人格模板 | 运行时实际读取；raw YAML/CLI 可改 |
| `personalities` | `DEFAULT_CONFIG` 里的 root-level 字段 | Dashboard schema 会暴露，但当前 CLI/gateway `/personality` 实际读 `agent.personalities` |
| `terminal.backend` | terminal 执行后端 | gateway 启动时桥接到 `TERMINAL_ENV`，建议重启 |
| `terminal.cwd` | messaging/API server 工具默认工作目录 | gateway 启动时桥接到 `TERMINAL_CWD`；建议重启并清理旧 terminal session |
| `terminal.timeout` | terminal 命令默认超时 | gateway 启动时桥接到 `TERMINAL_TIMEOUT`，建议重启 |
| `terminal.docker_image` | Docker backend image | 新 terminal/container 生效；建议重启 |
| `terminal.docker_volumes` | Docker backend volume mounts | gateway 启动时桥接到 `TERMINAL_DOCKER_VOLUMES`，建议重启 |
| `terminal.docker_mount_cwd_to_workspace` | 是否把宿主 cwd 挂到 Docker `/workspace` | 新 Docker terminal session 生效 |
| `terminal.container_*` | container CPU/memory/disk/persistence | 新 container 生效 |
| `browser.*` | browser tool 超时、录制、私网访问、CDP、dialog policy 等 | 新 browser/tool session 生效 |
| `checkpoints.*` | 文件修改前 snapshot 策略 | 新 agent/tool call 读取 |
| `file_read_max_chars` | 单次 read_file 最大字符 | 新 tool 调用读取 |
| `tool_output.*` | terminal/read_file 输出截断阈值 | 新 tool 调用读取 |
| `compression.enabled` | 是否自动压缩上下文 | 新 agent compressor 生效 |
| `compression.threshold` | 上下文使用率达到多少触发压缩 | 新 agent compressor 生效 |
| `compression.target_ratio` | 压缩后保留的目标比例 | 新 agent compressor 生效 |
| `compression.protect_last_n` | 压缩时保护最近 N 条消息 | 新 agent compressor 生效 |
| `context.engine` | context management engine，默认 `compressor` | 新 agent 生效 |
| `memory.memory_enabled` | 是否注入内置 memory | 新 system prompt 生效 |
| `memory.user_profile_enabled` | 是否注入 user profile | 新 system prompt 生效 |
| `memory.memory_char_limit` / `memory.user_char_limit` | 注入字符上限 | 新 system prompt 生效 |
| `memory.provider` | 外部 memory provider plugin | 新 agent/memory manager 生效 |
| `skills.external_dirs` | 外部 skill 目录 | 新 skill scan / 新 agent 生效 |
| `skills.disabled` | 全局禁用 skill 列表 | `PUT /api/skills/toggle` 写这里；新 prompt 生效 |
| `skills.platform_disabled` | 平台级禁用 skill 列表 | 运行时按平台读取 |
| `skills.template_vars` | SKILL.md 变量替换 | skill load 时生效 |
| `skills.inline_shell` | 是否执行 SKILL.md 里的 inline shell | skill load 时生效，安全敏感 |
| `skills.guard_agent_created` | agent 创建/编辑 skill 时是否扫描危险内容 | skill_manage 时生效 |
| `display.*` | CLI/TUI/gateway 展示、streaming、skin、reasoning 等 | UI/新会话读取；部分需要重启 UI/gateway |
| `dashboard.theme` | Web dashboard 主题 | `PUT /api/dashboard/theme` 写入，前端刷新/状态更新后生效 |
| `privacy.redact_pii` | messaging 上下文 PII 脱敏 | gateway 新消息处理读取 |
| `tts.*`、`stt.*`、`voice.*` | 语音/TTS/STT provider 和模型设置 | 对应工具/语音流程读取 |
| `human_delay.*` | 模拟输入/打字延迟 | UI/gateway display 读取 |
| `delegation.*` | subagent 模型、provider、并发、超时、审批策略 | delegate_task 创建新子 agent 时生效 |
| `auxiliary.*` | vision/web_extract/compression/session_search/approval 等辅助模型 | 对应辅助任务新请求生效；部分由 gateway 启动时桥接到 env |
| `discord.channel_prompts`、`telegram.channel_prompts`、`slack.channel_prompts`、`mattermost.channel_prompts` | 平台/频道级 ephemeral system prompt | gateway 新消息合并进 prompt |
| `approvals.*` | dangerous command approval 策略 | 新 approval 判断读取；gateway 建议重启 |
| `command_allowlist` | 永久允许的危险命令模式 | approval 检查读取 |
| `quick_commands` | 用户自定义快速命令 | CLI/gateway command 解析读取 |
| `hooks`、`hooks_auto_accept` | shell hooks 和自动接受策略 | hook 注册/执行读取 |
| `security.*` | secret redact、tirith、私网 URL、blocklist | tool/browser/security 检查读取 |
| `cron.*` | cron response 包装、并发度 | scheduler 读取；长驻 scheduler 建议重启 |
| `code_execution.mode` | execute_code 使用 project/strict 模式 | 新 execute_code 调用读取 |
| `logging.*` | 日志级别、轮转大小、备份数 | logging setup 通常进程启动时生效，建议重启 |
| `model_catalog.*` | 远程模型 catalog URL、TTL | 模型 picker/catalog 刷新时读取 |
| `network.force_ipv4` | 强制 IPv4 网络连接 | 进程启动/新网络 client 生效，建议重启 |
| `sessions.*` | SessionDB 自动清理策略 | CLI/gateway/cron 启动清理时读取 |
| `timezone` | Hermes 时间显示/注入时区 | gateway 启动时桥接到 `HERMES_TIMEZONE`；新 prompt/时间函数读取 |

## Skill 管理接口

| API | 行为 |
| --- | --- |
| `GET /api/skills` | 调用 `tools.skills_tool._find_all_skills(skip_disabled=True)` 扫描所有 skills，再读取 `config.yaml` 的 disabled 列表标记 `enabled` |
| `PUT /api/skills/toggle` | Body `{name, enabled}`；`enabled=false` 时把 skill 名加入 `skills.disabled`，`enabled=true` 时移除 |

注意点：

- Dashboard 的 skill 开关不是调用 gateway API，也不是直接通知运行中 agent。
- 它本质上是改 `config.yaml.skills.disabled`。
- 运行中 agent 已经缓存了 system prompt 和 skill index，通常不会立刻变化。
- 新 agent、新会话、新 system prompt 构建后生效。为了避免 prompt caching 失效，Hermes 对这类 prompt 状态变化通常倾向于“下个会话生效”。

## Toolset 接口

`GET /api/tools/toolsets` 返回可配置 toolsets：

| 返回字段 | 含义 |
| --- | --- |
| `name` | toolset key |
| `label` | UI label |
| `description` | 描述 |
| `enabled` | 是否在 CLI 平台当前有效 toolsets 中 |
| `available` | 当前实现等同于 `enabled` |
| `configured` | `_toolset_has_keys(name, config)` 判断相关 key/env 是否配置 |
| `tools` | `resolve_toolset(name)` 展开的工具名 |

当前 Dashboard 只有列表接口，没有 `PUT /api/tools/toolsets/toggle`。它读取的是 `_get_platform_tools(config, "cli")`，不是 `api_server` 平台。如果你要控制 API server 的 toolsets，应配置 `platform_toolsets.api_server`，通常通过 raw YAML/CLI 完成。

## 日志接口

`GET /api/logs` 读取 `HERMES_HOME/logs/` 下的日志。

| Query | 默认 | 说明 |
| --- | --- | --- |
| `file` | `agent` | 日志逻辑名，来自 `hermes_cli.logs.LOG_FILES` |
| `lines` | `100` | 返回尾部行数；无 search 时最多读 500 行，有 search 时先读 2000 行再过滤 |
| `level` | 空 | 最低日志级别；`ALL` 或空表示不过滤 |
| `component` | 空 | 按 `hermes_logging.COMPONENT_PREFIXES` 过滤 |
| `search` | 空 | 大小写不敏感的子串搜索 |

内置日志名：

| `file` | 文件 |
| --- | --- |
| `agent` | `agent.log` |
| `errors` | `errors.log` |
| `gateway` | `gateway.log` |

内置 component：

| `component` | logger 前缀 |
| --- | --- |
| `gateway` | `gateway` |
| `agent` | `agent`、`run_agent`、`model_tools`、`batch_runner` |
| `tools` | `tools` |
| `cli` | `hermes_cli`、`cli` |
| `cron` | `cron` |

## LLM Provider 与 API Key 管理

Dashboard provider/key 管理分两类：`.env` 变量和 OAuth。

### `.env` 管理

| API | Body | 说明 |
| --- | --- | --- |
| `GET /api/env` | 无 | 遍历 `OPTIONAL_ENV_VARS`，返回每个 key 的脱敏状态和元数据 |
| `PUT /api/env` | `{key,value}` | 写入 `HERMES_HOME/.env`，并更新 dashboard 进程 `os.environ` |
| `DELETE /api/env` | `{key}` | 从 `.env` 删除 key，并更新 dashboard 进程 `os.environ` |
| `POST /api/env/reveal` | `{key}` | 返回明文值；有 token 校验、5 次/30 秒频率限制、审计日志 |

`GET /api/env` 单项返回字段：

| 字段 | 含义 |
| --- | --- |
| `is_set` | `.env` 中是否有值 |
| `redacted_value` | 脱敏后的值 |
| `description` | 变量说明 |
| `url` | 获取 key 的入口 |
| `category` | `provider`、`tool`、`messaging`、`setting` 等 |
| `is_password` | 是否应以密码形式输入 |
| `tools` | 关联工具 |
| `advanced` | 是否高级项 |

常见 LLM provider env：

| Provider/用途 | env |
| --- | --- |
| Nous Portal | `NOUS_BASE_URL`，OAuth credential store |
| OpenRouter | `OPENROUTER_API_KEY` |
| Google/Gemini | `GOOGLE_API_KEY`、`GEMINI_API_KEY`、`GEMINI_BASE_URL`、`HERMES_GEMINI_CLIENT_ID`、`HERMES_GEMINI_CLIENT_SECRET`、`HERMES_GEMINI_PROJECT_ID` |
| xAI | `XAI_API_KEY`、`XAI_BASE_URL` |
| NVIDIA NIM | `NVIDIA_API_KEY`、`NVIDIA_BASE_URL` |
| Z.AI/GLM | `GLM_API_KEY`、`ZAI_API_KEY`、`Z_AI_API_KEY`、`GLM_BASE_URL` |
| Kimi/Moonshot | `KIMI_API_KEY`、`KIMI_BASE_URL`、`KIMI_CN_API_KEY` |
| StepFun | `STEPFUN_API_KEY`、`STEPFUN_BASE_URL` |
| Arcee AI | `ARCEEAI_API_KEY`、`ARCEE_BASE_URL` |
| MiniMax | `MINIMAX_API_KEY`、`MINIMAX_BASE_URL`、`MINIMAX_CN_API_KEY`、`MINIMAX_CN_BASE_URL` |
| DeepSeek | `DEEPSEEK_API_KEY`、`DEEPSEEK_BASE_URL` |
| DashScope/Qwen | `DASHSCOPE_API_KEY`、`DASHSCOPE_BASE_URL`、`HERMES_QWEN_BASE_URL` |
| OpenCode | `OPENCODE_ZEN_API_KEY`、`OPENCODE_ZEN_BASE_URL`、`OPENCODE_GO_API_KEY`、`OPENCODE_GO_BASE_URL` |
| Hugging Face | `HF_TOKEN`、`HF_BASE_URL` |
| Ollama Cloud | `OLLAMA_API_KEY`、`OLLAMA_BASE_URL` |
| Xiaomi MiMo | `XIAOMI_API_KEY`、`XIAOMI_BASE_URL` |
| AWS Bedrock | `AWS_REGION`、`AWS_PROFILE`，以及 `bedrock.*` config |
| Azure Foundry | `AZURE_FOUNDRY_API_KEY`、`AZURE_FOUNDRY_BASE_URL` |
| Custom OpenAI-compatible | `OPENAI_API_KEY`、`OPENAI_BASE_URL`，或 `model.base_url` / `providers` 配置 |
| API server | `API_SERVER_ENABLED`、`API_SERVER_KEY`、`API_SERVER_PORT`、`API_SERVER_HOST`、`API_SERVER_MODEL_NAME` |

### OAuth 管理

| Provider id | Flow | CLI fallback | 说明 |
| --- | --- | --- | --- |
| `anthropic` | `pkce` | `hermes auth add anthropic` | 打开 Anthropic auth URL，粘贴 callback code，保存 Hermes OAuth file + credential pool |
| `claude-code` | `external` | `claude setup-token` | 读取 Claude Code CLI credential；Dashboard 不直接登录 |
| `nous` | `device_code` | `hermes auth add nous` | 展示 user code + verification URL，后台 poll 并持久化 Nous creds |
| `openai-codex` | `device_code` | `hermes auth add openai-codex` | OpenAI Codex device flow，保存 credential pool entry |
| `qwen-oauth` | `external` | `hermes auth add qwen-oauth` | 读取 Qwen CLI auth 状态 |

接口：

| API | 说明 |
| --- | --- |
| `GET /api/providers/oauth` | 列出 OAuth provider catalog 和当前状态 |
| `POST /api/providers/oauth/{provider_id}/start` | 启动 PKCE 或 device-code session |
| `POST /api/providers/oauth/{provider_id}/submit` | 提交 PKCE code |
| `GET /api/providers/oauth/{provider_id}/poll/{session_id}` | 轮询 device-code session |
| `DELETE /api/providers/oauth/{provider_id}` | 删除 Hermes 管理的 provider credential |
| `DELETE /api/providers/oauth/sessions/{session_id}` | 取消 in-memory OAuth session |

## 人格、系统提示词、SOUL.md

Hermes 的 system prompt 不是一个单独字段，而是多层组合：

| 层级 | 来源 | Dashboard 专用 API | 说明 |
| --- | --- | --- | --- |
| 主人格 identity | `HERMES_HOME/SOUL.md` | 无 | `load_soul_md()` 读取；存在时替代默认 identity |
| 默认 identity | 代码内 `DEFAULT_AGENT_IDENTITY` | 无 | 没有 `SOUL.md` 时使用 |
| ephemeral system overlay | `HERMES_EPHEMERAL_SYSTEM_PROMPT` 或 `agent.system_prompt` | 无专用 UI；可用 `/api/config/raw` 或 `.env` API | 追加到 system prompt，不进入 cached base prompt |
| 预设人格 | `agent.personalities` | 无专用 UI；`/personality` 命令使用 | 支持字符串或 `{description, system_prompt, tone, style}` |
| API 临时 system | `/v1/chat/completions` 的 system message、`/v1/responses` 的 `instructions` | 这是 Gateway API，不是 Dashboard API | 只对对应 API conversation/run 生效 |
| 平台频道提示词 | `*.channel_prompts` | raw YAML | gateway 根据平台/channel 合并为 ephemeral prompt |
| Memory | `memory.*` + memory store/provider | Dashboard 无 memory 内容编辑 API | 构建 system prompt 时注入 |
| Skills | skill dirs + `skills.disabled` | `GET /api/skills`、`PUT /api/skills/toggle` | 新 prompt 生效 |
| Project context | `HERMES.md`、`AGENTS.md`、`CLAUDE.md`、`.cursorrules` | 无专用 API | 从 cwd/`TERMINAL_CWD` 发现并注入 |

关键结论：

- Dashboard 没有“编辑 `SOUL.md`”的 REST API。要改主人格，需要修改共享 `HERMES_HOME/SOUL.md`。
- Dashboard 表单 schema 不完整覆盖运行时人格字段。当前运行时 `/personality` 读的是 `agent.personalities`，而 `DEFAULT_CONFIG` 里也存在 root-level `personalities`，这两个不要混用。
- 运行中的 agent 不会因为 `SOUL.md` 或 prompt 配置变化立即改写历史 system prompt。新会话、新 agent、或重启后更稳定。

推荐配置：

```yaml
agent:
  system_prompt: "始终用中文回答，保持简洁。"
  personalities:
    reviewer:
      description: "严谨代码审查人格"
      system_prompt: "你是一个严谨的 senior engineer，优先指出风险和缺陷。"
      tone: "calm, precise"
      style: "code-review first"
```

如果只想临时覆盖所有 API-call prompt，也可以通过 `.env`/环境变量：

```env
HERMES_EPHEMERAL_SYSTEM_PROMPT=始终用中文回答。
```

## 模型参数修改后是否需要重启

结论要分“配置文件被改了”和“运行进程是否已经把它读进内存/env”两层看。

| 改动 | Dashboard 进程 | Gateway/API server 进程 | 是否建议重启 |
| --- | --- | --- | --- |
| `PUT /api/config` 修改 `model.default` | 配置文件立即更新 | API server `_create_agent()` 每次请求会读 `_resolve_gateway_model()`，通常下一次请求生效 | 通常不需要；已有 run 不变 |
| 修改 `model.provider`、`model.base_url`、`model.api_mode` | 配置文件立即更新 | provider resolution 每次创建 agent 时读取 config/env，通常下一次请求生效 | 通常不需要；如果同时改了 env，建议重启 |
| 修改 `model.context_length` / `model_context_length` | 配置文件立即更新 | 新 agent 初始化 compressor 时读取 | 通常不需要；已有 agent 不变 |
| `PUT /api/env` 修改 provider API key | dashboard `os.environ` 立即更新 | 另一个进程/容器不会自动重读 `.env` | 建议重启 gateway/API server |
| OAuth 登录/断开 | dashboard 可立即看到文件状态 | 新 agent 通常能读到共享 credential 文件；已有 agent 不变 | 长驻 gateway 建议重启或开新 session |
| 修改 `API_SERVER_HOST`、`API_SERVER_PORT`、`API_SERVER_KEY`、`API_SERVER_ENABLED` | `.env` 更新 | API server 监听地址、端口、鉴权 key 在 adapter 初始化/启动时确定 | 必须重启 gateway/API server |
| 修改 `API_SERVER_MODEL_NAME` | `.env` 更新 | `/v1/models` advertised name 在 adapter 初始化时确定；不等于真实 agent model | 需要重启才更新 `/v1/models` 展示 |
| 修改 `terminal.cwd`、`terminal.backend`、`terminal.docker_*` | 配置文件更新 | gateway 启动时桥接到 `TERMINAL_*` env；旧 terminal session 可能保留旧值 | 建议重启 gateway，并清理旧 terminal session |
| 修改 `agent.max_turns` | 配置文件更新 | gateway 启动时桥接到 `HERMES_MAX_ITERATIONS`，API server 创建 agent 时读 env | 建议重启 |
| 修改 `agent.gateway_timeout` 等 gateway 运行参数 | 配置文件更新 | 多数在 gateway 启动时桥接/缓存 | 建议重启 |
| 修改 `platform_toolsets.api_server` | 配置文件更新 | API server 每次 `_create_agent()` 会调用 `_get_platform_tools(user_config, "api_server")` | 通常下一次请求生效；已有 run 不变 |
| 修改 `skills.disabled` | 配置文件更新 | 新 prompt/新 agent 构建 skill prompt 时读取 | 新会话或重启更稳 |
| 修改 `SOUL.md` / `agent.system_prompt` | 文件/配置更新 | 运行中 agent 不改历史 prompt；新 prompt 生效 | 新会话或重启更稳 |
| 修改 `logging.*` | 配置文件更新 | logging setup 通常进程启动时完成 | 建议重启 |
| 修改 `network.force_ipv4` | 配置文件更新 | gateway 启动早期应用 | 建议重启 |

重要补充：OpenAI-compatible 请求体里的 `model` 字段主要用于兼容响应格式和客户端展示。当前 API server 创建真实 agent 时使用的是 Hermes 配置解析出的模型。直接在 `/v1/chat/completions` 或 `/v1/responses` 请求体里传不同 `model`，不等价于 per-request 切换真实模型。

## 重启与后台动作接口

Dashboard 的重启/更新接口不会在 HTTP 请求里阻塞执行，而是 spawn 后台子进程。

```text
POST /api/gateway/restart  -> python -m hermes_cli.main gateway restart
POST /api/hermes/update    -> python -m hermes_cli.main update
```

返回示例：

```json
{
  "ok": true,
  "pid": 12345,
  "name": "gateway-restart"
}
```

后台日志：

| action name | log |
| --- | --- |
| `gateway-restart` | `HERMES_HOME/logs/gateway-restart.log` |
| `hermes-update` | `HERMES_HOME/logs/hermes-update.log` |

查询状态：

```text
GET /api/actions/gateway-restart/status?lines=200
GET /api/actions/hermes-update/status?lines=200
```

返回示例：

```json
{
  "name": "gateway-restart",
  "running": false,
  "exit_code": 0,
  "pid": 12345,
  "lines": ["..."]
}
```

在双容器部署中，`POST /api/gateway/restart` 是在 Dashboard 容器里执行 `python -m hermes_cli.main gateway restart`。如果 gateway 在另一个容器里，这个接口是否能真正重启目标 gateway，取决于两个容器的进程管理方式、共享 `HERMES_HOME`、PID/服务控制是否可达。状态探测可以靠 `GATEWAY_HEALTH_URL`，但重启不是远程调用 gateway 的 `/health` 或 `/v1/*`。

## Dashboard 与 Gateway 分容器部署要点

要让 Dashboard 管理到同一套 Hermes 状态，至少应共享同一个 `HERMES_HOME`：

```yaml
volumes:
  - ./data:/opt/data
environment:
  - HERMES_HOME=/opt/data
```

Dashboard 读取：

| 数据 | 路径 |
| --- | --- |
| config | `$HERMES_HOME/config.yaml` |
| env/API keys | `$HERMES_HOME/.env` |
| sessions | `$HERMES_HOME/state.db` |
| logs | `$HERMES_HOME/logs/` |
| user skills/plugins/themes | `$HERMES_HOME/skills/`、`plugins/`、`dashboard-themes/` |
| main personality | `$HERMES_HOME/SOUL.md` |

Gateway 状态显示有两条路：

- 同容器/共享 runtime 状态文件：Dashboard 通过本地 PID/status 文件判断。
- 跨容器：设置 `GATEWAY_HEALTH_URL=http://gateway:8642`，Dashboard 会探测 `/health/detailed`，失败再尝试 `/health`。

因此，“Dashboard 看到的 skill/config/personality”主要来自共享文件，不是从 gateway 的 `/v1` 网关层直接拉取。
