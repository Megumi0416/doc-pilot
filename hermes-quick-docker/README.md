# Hermes Gateway 快速 Docker 启动

这个目录用于通过 Docker Compose 快速运行 `hermes-agent-reborn:0.1.1`，
并启用 `business-api-platform` 插件。配置、日志、插件和会话数据都会持久化
在 `quick_docker/hermes-data` 中。

先可以pull一下镜像：

```sh
docker pull kevinroo/hermes-agent-reborn:0.1.1
```

## 1. 准备环境变量

复制环境变量模板：

```powershell
Copy-Item .env.example .env
```

编辑 `.env`，至少填写：

```env
BUSINESS_API_KEY=你的业务接口访问密钥
```

默认情况下，Business API 插件在容器内监听 `8765`，并暴露到宿主机
`24000` 端口：

```text
http://localhost:24000
```

如需改宿主机端口，例如改成 `25000`：

```env
BUSINESS_API_HOST_PORT=25000
```

## 2. 初始化目录权限

首次启动前建议运行一次：

```powershell
docker compose --profile init run --rm init-permissions
```

这个命令会确保下面这些目录能被容器内的 `hermes` 用户写入：

```text
./hermes-data/plugins
./hermes-data/tmp
./workspace
```

安装插件、上传文件、生成临时文件时都会用到这些目录。

## 3. 配置模型提供商

首次使用时运行 Hermes 初始化向导：

```powershell
docker compose run --rm gateway setup
```

这里可以配置 LLM provider、模型、API key 和 Hermes 基础设置。
配置会保存到：

```text
quick_docker/hermes-data/config.yaml
quick_docker/hermes-data/.env
```

后续如果只想修改模型/provider，可以运行：

```powershell
docker compose run --rm gateway model
```

修改后重启 gateway 生效：

```powershell
docker compose restart gateway
```

## 4. 安装 Business API 插件

安装并启用插件：

```powershell
docker compose run --rm gateway plugins install https://github.com/Savlgoodman/hermes-business-api-plugin --enable
```

如果修改了插件相关环境变量，建议重建 gateway 容器：

```powershell
docker compose up -d --force-recreate gateway
```

## 5. 管理 Skills

当前这个 quick Docker 环境建议只保留业务需要的 skill，例如
`minimax-docx`，关闭其他无关 skill，避免模型看到太多不必要能力。

交互式启用/禁用 skill：

```powershell
docker compose run --rm gateway skills config
```

查看当前启用的 skill：

```powershell
docker compose run --rm gateway skills list --enabled-only
```

禁用状态保存在：

```text
quick_docker/hermes-data/config.yaml
```

对应字段：

```yaml
skills:
  disabled:
    - some-skill
```

如果想重新启用某个 skill，可以用 `skills config` 交互式开启，或者手动从
`skills.disabled` 列表里删除它，然后重启 gateway。

## 6. 启动 Gateway

启动：

```powershell
docker compose up -d
```

查看日志：

```powershell
docker compose logs -f gateway
```

停止：

```powershell
docker compose down
```

## 环境变量说明

这些变量定义在 `.env.example`，由 `docker-compose.yml` 读取。

| 变量 | 默认值 | 用途 |
| --- | --- | --- |
| `HERMES_UID` | `10000` | 容器内 `hermes` 用户 UID，用于写入 `./hermes-data`。 |
| `HERMES_GID` | `10000` | 容器内 `hermes` 用户组 GID。 |
| `BUSINESS_API_KEY` | 空 | Business API 插件的 Bearer token。 |
| `BUSINESS_API_ENABLED` | `true` | 通过环境变量启用 Business API 插件。 |
| `BUSINESS_API_HOST` | `0.0.0.0` | 插件在容器内监听的地址。Docker 映射端口时应使用 `0.0.0.0`。 |
| `BUSINESS_API_PORT` | `8765` | 插件在容器内监听的端口。 |
| `BUSINESS_API_HOST_PORT` | `24000` | 暴露到宿主机的端口。 |
| `BUSINESS_API_WORKSPACE_ROOT` | `/opt/workspace` | 插件允许上传/下载文件的容器内根目录。 |
| `BUSINESS_API_MAX_UPLOAD_BYTES` | `104857600` | 单文件上传大小上限，默认 100MB。 |

## 持久化目录

| 宿主机路径 | 容器路径 | 用途 |
| --- | --- | --- |
| `./hermes-data` | `/opt/data` | Hermes 配置、会话、日志、skills、插件和状态文件。 |
| `./workspace` | `/opt/workspace` | Business API 插件的上传/下载工作区。 |

容器可以删除并重新创建，只要保留这两个目录，Hermes 配置和插件数据就不会丢失。
