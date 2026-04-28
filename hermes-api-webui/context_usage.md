# Context Usage Dashboard API

This document explains the dashboard plugin API exposed by
`plugins/context_usage/dashboard/plugin_api.py`.

It is intended for WebUI / frontend integrations that want to inspect:

- the token usage of a single `/v1/responses` call
- the cumulative usage of the current Hermes session
- the current context-window pressure for that session
- compression lineage when Hermes rotates `session_id` during context compression


## 1. What This Plugin Does

The `context-usage` plugin has two separate pieces:

1. A normal Hermes plugin hook
   It listens to `post_api_request` and writes the latest context snapshot for
   each `session_id` into:

   - `HERMES_HOME/plugins/context-usage/context_usage.db`

2. A dashboard plugin API
   It exposes HTTP endpoints under:

   - `/api/plugins/context-usage/...`

The dashboard API can be reachable even if the hook plugin is not enabled.
In that case:

- the route works
- `response` and `session.*` may still be available
- `snapshot` will be `null`
- `context.*` will fall back to zero / null values


## 2. Prerequisites

### 2.1 Enable the plugin

The hook plugin is opt-in. You must enable it in the active
`HERMES_HOME/config.yaml`:

```yaml
plugins:
  enabled:
    - context-usage
```

Then restart the processes that actually run agent turns:

- `hermes dashboard`
- the gateway / api_server process that serves `/v1/responses`

If you only restart the dashboard but not the process that executes agent
requests, the dashboard API will still load, but no new snapshots will be
written.


### 2.2 Make sure you are editing the correct config

Hermes loads config from the active `HERMES_HOME`, not necessarily from the
repo-local `data/config.yaml`.

Check:

- `GET /api/status`

and inspect:

- `hermes_home`

That is the config location whose `plugins.enabled` list must contain
`context-usage`.


## 3. Authentication

The dashboard API accepts either:

1. The dashboard session token used by the built-in frontend
2. `Authorization: Bearer <API_SERVER_KEY>`

For external WebUI integrations, the recommended choice is:

```http
Authorization: Bearer <API_SERVER_KEY>
```

Example:

```bash
curl \
  -H "Authorization: Bearer YOUR_API_SERVER_KEY" \
  http://127.0.0.1:9119/api/plugins/context-usage/by-response/resp_xxx
```


## 4. Endpoints

### 4.1 By response

```http
GET /api/plugins/context-usage/by-response/{response_id}
```

Use this when your client already has a Hermes `/v1/responses` `response_id`.

This endpoint:

1. Loads the stored response from `ResponseStore`
2. Reads the `session_id` associated with that response
3. Projects that `session_id` forward to the latest compression continuation
4. Returns:
   - the stored response object
   - the latest context snapshot for the resolved live session
   - live and logical session totals


### 4.2 By session

```http
GET /api/plugins/context-usage/by-session/{session_id}
```

Use this when you already know the Hermes `session_id`.

This endpoint also follows compression continuations automatically.


### 4.3 By conversation

```http
GET /api/plugins/context-usage/by-conversation/{conversation}
```

Use this when your `/v1/responses` client uses the `conversation` field.

This endpoint:

1. Resolves `conversation -> latest response_id`
2. Loads the stored response
3. Resolves its session to the latest live session
4. Returns the same payload structure as `by-response`


## 5. Response Shape

All three endpoints return the same top-level structure:

```json
{
  "lookup": { ... },
  "response": { ... },
  "context": { ... },
  "snapshot": { ... },
  "session": {
    "live": { ... },
    "logical": { ... }
  }
}
```


## 6. Field Semantics

### 6.1 `lookup`

Example:

```json
"lookup": {
  "kind": "response",
  "response_id": "resp_xxx",
  "conversation": null,
  "requested_session_id": "sess_old",
  "resolved_session_id": "sess_new",
  "follows_compression": true
}
```

Meaning:

- `kind`
  Which lookup path was used: `response`, `session`, or `conversation`

- `requested_session_id`
  The original session found from the response / request

- `resolved_session_id`
  The live session after following compression lineage

- `follows_compression`
  `true` if the original session had already been rotated by compression


### 6.2 `response`

This is the stored Hermes response object from `ResponseStore`.

For `by-response` and `by-conversation`, this is typically present.
For `by-session`, it is usually `null`.

Important:

- `response.usage` is the usage of that single response/request
- it is not the cumulative usage of the whole session

Example:

```json
"response": {
  "id": "resp_xxx",
  "object": "response",
  "status": "completed",
  "usage": {
    "input_tokens": 10259,
    "output_tokens": 334,
    "total_tokens": 10593
  }
}
```

Interpretation:

- `input_tokens`
  Tokens sent for that one response

- `output_tokens`
  Tokens generated for that one response

- `total_tokens`
  Single-response total


### 6.3 `context`

This is the current context-window pressure view derived from the latest
stored snapshot for the resolved live session.

Example:

```json
"context": {
  "context_length": 200000,
  "threshold_tokens": 100000,
  "last_prompt_tokens": 4200,
  "last_completion_tokens": 256,
  "compression_count": 1,
  "usage_percent": 2.1
}
```

Meaning:

- `context_length`
  Effective context window size used by the session's current model /
  context engine

- `threshold_tokens`
  Compression threshold in tokens

- `last_prompt_tokens`
  Prompt tokens for the latest recorded API call in that session

- `last_completion_tokens`
  Completion tokens for the latest recorded API call in that session

- `compression_count`
  How many times the session has been compacted

- `usage_percent`
  `last_prompt_tokens / context_length * 100`

Important caveat:

- `context` is session-latest state
- it is not guaranteed to be the historical context state at the exact moment
  when `response_id` was originally produced


### 6.4 `snapshot`

This is the raw latest hook snapshot for the resolved live session, minus the
nested `context` block that is already broken out into `context`.

Example fields:

```json
"snapshot": {
  "captured_at": 1710000000.0,
  "platform": "api_server",
  "model": "hermes-agent",
  "provider": "test-provider",
  "base_url": "https://example.invalid",
  "api_mode": "chat_completions",
  "api_call_count": 3,
  "api_duration": 0.42,
  "finish_reason": "stop",
  "message_count": 8,
  "approx_input_tokens": 4100,
  "request_char_count": 9000,
  "max_tokens": 4096,
  "response_model": "hermes-agent",
  "assistant_content_chars": 128,
  "assistant_tool_call_count": 1,
  "usage": { ... },
  "session_usage": { ... }
}
```

Useful parts:

- `usage`
  Normalized usage for the latest recorded API call

- `session_usage`
  Session cumulative totals as seen at snapshot time

- `approx_input_tokens`
  Rough pre-request estimate used before the call

- `response_model`
  Model name reported by the provider


### 6.5 `session.live`

This is the live `sessions` row from Hermes `state.db` for the resolved
current session.

It is cumulative.

Example:

```json
"session": {
  "live": {
    "id": "sess_live",
    "parent_session_id": null,
    "model": "MiniMax-M2.7-highspeed",
    "started_at": 1777384910.6040046,
    "ended_at": null,
    "end_reason": null,
    "message_count": 4,
    "tool_call_count": 0,
    "api_call_count": 2,
    "input_tokens": 19604,
    "output_tokens": 384,
    "total_tokens": 19988,
    "cache_read_tokens": 886,
    "cache_write_tokens": 0,
    "reasoning_tokens": 0,
    "estimated_cost_usd": 0.0,
    "cost_status": "unknown",
    "cost_source": "none"
  }
}
```

Interpretation:

- `session.live.*` is cumulative for the current live session only
- this is not a single-response value


### 6.6 `session.logical`

This aggregates the whole logical conversation across compression boundaries.

If no compression has happened:

- `segment_count = 1`
- `session.logical` is usually the same as `session.live`

If compression has happened:

- `segment_count > 1`
- `session_ids` will list the root-to-tip lineage
- token totals are summed across all compression segments

Example:

```json
"logical": {
  "root_session_id": "sess_root",
  "tip_session_id": "sess_tip",
  "session_ids": ["sess_root", "sess_mid", "sess_tip"],
  "segment_count": 3,
  "input_tokens": 500000,
  "output_tokens": 12000,
  "total_tokens": 512000
}
```


## 7. Single Response vs Whole Session

This distinction is the most important one for frontend integration.

### Single response usage

Use:

- `response.usage`

This answers:

- "How many tokens did this one `/v1/responses` call consume?"


### Current live session cumulative usage

Use:

- `session.live`

This answers:

- "How many tokens has the current live session consumed so far?"


### Whole logical conversation cumulative usage

Use:

- `session.logical`

This answers:

- "How many tokens has this conversation consumed across compression-induced
  session rotations?"


### Current context pressure

Use:

- `context`

This answers:

- "How close is the current session to its context limit right now?"


## 8. Compression Behavior

Hermes may rotate `session_id` during context compression.

The plugin API handles that automatically:

- `requested_session_id`
  The original session referenced by the response

- `resolved_session_id`
  The latest descendant session after following compression lineage

This matters because:

- old `response_id`s may still point to the pre-compression session
- but future turns continue on the post-compression child session

The API is designed so that your WebUI can stay on a stable response /
conversation identifier while Hermes internally rotates sessions.


## 9. Why `snapshot` Might Be `null`

If you see:

```json
"snapshot": null,
"context": {
  "context_length": 0,
  "threshold_tokens": 0,
  "last_prompt_tokens": 0,
  "last_completion_tokens": 0,
  "compression_count": 0,
  "usage_percent": null
}
```

the most common reason is:

- the dashboard API route is loaded
- but the hook plugin that writes snapshots is not enabled

Check:

```yaml
plugins:
  enabled:
    - context-usage
```

and restart both:

- dashboard
- the process that serves `/v1/responses`

Other possible reasons:

- you are editing the wrong `config.yaml`
- the request was made before the plugin was enabled
- the session has not produced a new post-enable API call yet


## 10. Recommended WebUI Usage Pattern

### If your frontend uses `/v1/responses`

Best option:

- store `response_id`
- call `by-response/{response_id}`

Why:

- easiest to tie usage to the exact assistant reply shown in the UI
- automatically resolves the correct live session even after compression


### If your frontend uses Hermes `conversation`

Best option:

- call `by-conversation/{conversation}`

Why:

- you do not need to track the latest `response_id` yourself
- Hermes resolves `conversation -> latest response_id`


### If your frontend already tracks `session_id`

Best option:

- call `by-session/{session_id}`

Why:

- direct lookup
- still compression-aware


## 11. Frontend Mapping Suggestions

Suggested UI mapping:

- "This turn"
  use `response.usage`

- "Session total"
  use `session.live.total_tokens`

- "Conversation total"
  use `session.logical.total_tokens`

- "Context used now"
  use `context.last_prompt_tokens`

- "Context window"
  use `context.context_length`

- "Context usage %"
  use `context.usage_percent`

- "Compression count"
  use `context.compression_count`


## 12. Example Fetch

```ts
async function fetchContextUsageByResponse(
  dashboardBaseUrl: string,
  apiServerKey: string,
  responseId: string,
) {
  const resp = await fetch(
    `${dashboardBaseUrl}/api/plugins/context-usage/by-response/${encodeURIComponent(responseId)}`,
    {
      headers: {
        Authorization: `Bearer ${apiServerKey}`,
      },
    },
  );

  if (!resp.ok) {
    throw new Error(`context-usage request failed: ${resp.status}`);
  }

  return await resp.json();
}
```


## 13. Known Limitation

At the moment, snapshots are stored per `session_id`, not per `response_id`.

That means:

- `response.usage` is historical for that single response
- `session.live` and `session.logical` are cumulative
- `context` / `snapshot` reflect the latest known state of the resolved live
  session, not necessarily the exact historical state at the instant that
  `response_id` was first created

If you need true per-response historical context snapshots, the plugin would
need to persist snapshot history keyed by `response_id`.
