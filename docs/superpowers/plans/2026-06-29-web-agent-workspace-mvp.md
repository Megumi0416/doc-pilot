# Web Agent Workspace MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the first usable web-side Agent workspace so logged-in users can create conversations, upload files into a per-session workspace, chat with the default web-enabled Agent, and download generated files without seeing Agent configuration.

**Architecture:** Reuse the existing `domain.agent` tables and Hermes infrastructure, but move web-facing APIs to `/api/v1/agent/**` with web login isolation. Admin continues to configure Agent instances; web requests select the default web-enabled Agent server-side and never accept `agentInstanceId`, `model`, `baseUrl`, `apiKey`, or system prompt from the browser.

**Tech Stack:** Spring Boot MVC, MyBatis-Plus, Flyway, Java `HttpClient`, React/Vite/TypeScript, existing generated API where available and manual `fetch` for streaming.

---

### Task 1: Persist Web Agent Instance Flags

**Files:**
- Create: `spring-backend/src/main/resources/db/migration/V28__add_web_agent_workspace_config.sql`
- Modify: `spring-backend/src/main/java/com/docpilot/domain/agent/model/entity/AgentInstance.java`

- [ ] Add `web_enabled` and `web_default` columns with comments and indexes.
- [ ] Add `webEnabled` and `webDefault` entity fields.
- [ ] Run `mvn test -Dtest=AgentPromptTemplateRendererTest`.
- [ ] Commit `feat: 增加前台Agent实例配置字段`.

### Task 2: Add Workspace Path Utility

**Files:**
- Create: `spring-backend/src/main/java/com/docpilot/infra/agent/AgentWorkspacePathResolver.java`
- Create: `spring-backend/src/test/java/com/docpilot/infra/agent/AgentWorkspacePathResolverTest.java`

- [ ] Write tests for parent workspace normalization, web conversation workspace generation, safe relative path validation, and Hermes file path conversion.
- [ ] Run the test and confirm it fails before implementation.
- [ ] Implement the resolver.
- [ ] Run the test and confirm it passes.
- [ ] Commit `feat: 增加Agent工作区路径解析器`.

### Task 3: Add Web Prompt Rendering Runtime

**Files:**
- Modify: `spring-backend/src/main/java/com/docpilot/infra/agent/AgentPromptTemplateRenderer.java`
- Create: `spring-backend/src/main/java/com/docpilot/web/service/impl/WebAgentRuntimeSupport.java`
- Create: `spring-backend/src/test/java/com/docpilot/web/service/impl/WebAgentRuntimeSupportTest.java`

- [ ] Add tests proving user input is not inserted into system instructions, uploaded file paths are formatted from safe relative paths, and DocPilot file contract uses workspace-relative `[file]outputs/file.ext[/file]`.
- [ ] Implement a small web runtime support component that selects variables and appends web file contract instructions.
- [ ] Commit `feat: 增加前台Agent运行时提示词支持`.

### Task 4: Hide Agent and Model Inputs from Web Conversation APIs

**Files:**
- Modify: `spring-backend/src/main/java/com/docpilot/web/model/dto/chat/WebCreateConversationDTO.java`
- Modify: `spring-backend/src/main/java/com/docpilot/web/model/dto/chat/WebChatStreamDTO.java`
- Modify: `spring-backend/src/main/java/com/docpilot/web/service/WebChatService.java`
- Modify: `spring-backend/src/main/java/com/docpilot/web/controller/WebConversationController.java`
- Modify: `spring-backend/src/main/java/com/docpilot/web/controller/WebChatController.java`
- Modify: `spring-backend/src/main/java/com/docpilot/web/service/impl/WebChatServiceImpl.java`

- [ ] Remove browser-supplied Agent instance and model from DTO/service signatures.
- [ ] Change paths to `/api/v1/agent/conversations`, `/api/v1/agent/conversation/detail`, `/api/v1/agent/conversation/create`, `/api/v1/agent/conversation/delete`, and `/api/v1/agent/chat/stream`.
- [ ] Select the default web-enabled Agent instance server-side.
- [ ] Initialize `owner_type = WEB`, `scene = WEB_WORKSPACE`, `workspace_path`, and `system_prompt_snapshot`.
- [ ] Commit `feat: 收敛前台Agent会话接口`.

### Task 5: Convert Web Chat to Runtime Prompt and Workspace Input

**Files:**
- Modify: `spring-backend/src/main/java/com/docpilot/web/service/impl/WebChatServiceImpl.java`

- [ ] Render dynamic instructions through `WebAgentRuntimeSupport`.
- [ ] Append per-turn file reminder to user input.
- [ ] Use Agent default model only.
- [ ] Keep `previous_response_id` behavior.
- [ ] Commit `feat: 接入前台Agent动态提示词`.

### Task 6: Add Agent File Metadata

**Files:**
- Modify: `spring-backend/src/main/resources/db/migration/V28__add_web_agent_workspace_config.sql`
- Create: `spring-backend/src/main/java/com/docpilot/domain/agent/model/entity/AgentFile.java`
- Create: `spring-backend/src/main/java/com/docpilot/domain/agent/mapper/AgentFileMapper.java`

- [ ] Create `agent_file` for upload and output file metadata.
- [ ] Add entity and mapper.
- [ ] Commit `feat: 增加Agent文件记录模型`.

### Task 7: Rework Web File APIs

**Files:**
- Modify: `spring-backend/src/main/java/com/docpilot/web/controller/WebWorkspaceController.java`
- Modify: `spring-backend/src/main/java/com/docpilot/web/service/WorkspaceFileService.java`
- Modify: `spring-backend/src/main/java/com/docpilot/web/service/impl/WorkspaceFileServiceImpl.java`
- Modify: `spring-backend/src/main/java/com/docpilot/web/model/vo/workspace/WorkspaceFileUploadVO.java`

- [ ] Move routes to `/api/v1/agent/files/upload`, `/api/v1/agent/files`, and `/api/v1/agent/files/download`.
- [ ] Require `conversationId`; reject browser-supplied Agent instance and target path.
- [ ] Upload through Hermes `/api/files` into the conversation workspace.
- [ ] Download through Hermes `/api/files` after validating the conversation and relative filename.
- [ ] Persist `agent_file` upload records.
- [ ] Commit `feat: 收敛前台Agent文件接口`.

### Task 8: Parse Assistant File Blocks

**Files:**
- Modify: `spring-backend/src/main/resources/db/migration/V28__add_web_agent_workspace_config.sql`
- Modify: `spring-backend/src/main/java/com/docpilot/domain/agent/model/entity/AgentMessage.java`
- Modify: `spring-backend/src/main/java/com/docpilot/web/model/vo/chat/WebMessageVO.java`
- Modify: `spring-backend/src/main/java/com/docpilot/web/service/impl/WebChatServiceImpl.java`

- [ ] Add `files_json` to `agent_message`.
- [ ] Parse `[file]relative/path.ext[/file]` after streaming completes.
- [ ] Store normalized file blocks in `files_json` and create `OUTPUT` file records when possible.
- [ ] Commit `feat: 记录Agent输出文件块`.

### Task 9: Update Web Frontend API Layer

**Files:**
- Modify: `web-frontend/src/api/chat-api.ts`
- Modify: `web-frontend/src/store/chat-store.ts`
- Modify: `web-frontend/src/types/chat.ts`

- [ ] Point conversation, stream, upload, and download calls to `/api/v1/agent/**`.
- [ ] Stop sending Agent instance and model.
- [ ] Use `filename` as workspace-relative path.
- [ ] Commit `feat: 对接前台Agent工作台接口`.

### Task 10: Verify Build and Workspace UI

**Files:**
- Modify only if build reveals small integration issues.

- [ ] Run `mvn test` or targeted backend tests plus `mvn compile`.
- [ ] Run `npm run build` in `web-frontend`.
- [ ] Fix compile errors in small commits if needed.
- [ ] Commit final integration fixes with focused messages.
