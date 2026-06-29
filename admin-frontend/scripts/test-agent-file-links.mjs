import assert from "node:assert/strict"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { execFileSync } from "node:child_process"
import { pathToFileURL } from "node:url"

const tempDir = mkdtempSync(join(tmpdir(), "agent-file-links-"))

try {
  const sourcePath = join("src", "pages", "system", "agent-debug", "file-links.ts")
  const emittedPath = join(tempDir, "file-links.js")

  execFileSync(
    "node",
    [
      "node_modules/typescript/bin/tsc",
      sourcePath,
      "--target",
      "ES2020",
      "--module",
      "ES2020",
      "--moduleResolution",
      "bundler",
      "--skipLibCheck",
      "--outDir",
      tempDir,
    ],
    { stdio: "inherit" },
  )

  writeFileSync(
    join(tempDir, "package.json"),
    JSON.stringify({ type: "module" }),
  )

  const emittedSource = readFileSync(emittedPath, "utf8")
  assert.match(emittedSource, /extractAssistantFileLinks/)
  assert.match(emittedSource, /getAgentFileDisplayInfo/)
  assert.match(emittedSource, /resolveAgentFileDownloadTarget/)

  const {
    extractAssistantFileLinks,
    getAgentFileDisplayInfo,
    resolveAgentFileDownloadTarget,
  } = await import(pathToFileURL(emittedPath))

  assert.deepEqual(
    extractAssistantFileLinks("\u6587\u4ef6\u4f4d\u7f6e\uff1a /opt/workspace/hello.txt"),
    [{ start: 6, end: 30, fileName: "/opt/workspace/hello.txt" }],
  )

  assert.deepEqual(
    extractAssistantFileLinks("\u5df2\u751f\u6210 `/opt/workspace/reports/\u5b63\u5ea6\u62a5\u544a.docx`\uff0c\u8bf7\u4e0b\u8f7d\u3002"),
    [{ start: 5, end: 37, fileName: "/opt/workspace/reports/\u5b63\u5ea6\u62a5\u544a.docx" }],
  )

  assert.deepEqual(
    extractAssistantFileLinks("\u7ed3\u679c\uff1a[file]/opt/workspace/hello.txt[/file]\n/opt/workspace/hello.txt"),
    [],
  )

  assert.deepEqual(
    resolveAgentFileDownloadTarget("/opt/workspace/hello.txt", 42),
    {
      conversationId: undefined,
      directoryPath: "/opt/workspace",
      resolvedFileName: "hello.txt",
    },
  )

  assert.deepEqual(
    resolveAgentFileDownloadTarget("hello.txt", 42),
    {
      conversationId: 42,
      directoryPath: "",
      resolvedFileName: "hello.txt",
    },
  )

  assert.deepEqual(
    getAgentFileDisplayInfo("conversations/35/\u5e2e\u4f60\u521b\u5efa\u4e00\u4e2a.txt"),
    {
      directoryPath: "conversations/35",
      displayName: "\u5e2e\u4f60\u521b\u5efa\u4e00\u4e2a.txt",
    },
  )

  assert.deepEqual(
    getAgentFileDisplayInfo("/opt/workspace/hello.txt"),
    {
      directoryPath: "/opt/workspace",
      displayName: "hello.txt",
    },
  )
} finally {
  rmSync(tempDir, { force: true, recursive: true })
}
