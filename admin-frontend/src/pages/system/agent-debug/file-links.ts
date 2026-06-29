export type AssistantFileLink = {
  end: number
  fileName: string
  start: number
}

export type AgentFileDownloadTarget = {
  conversationId?: number
  directoryPath: string
  resolvedFileName: string
}

export type AgentFileDisplayInfo = {
  directoryPath: string
  displayName: string
}

const FILE_TAG_REGEX = /\[file\]([\s\S]*?)\[\/file\]/g
const WORKSPACE_PATH_REGEX = /`?(\/opt\/workspace\/[^\s`\uFF0C\u3002\uFF1B\u3001\uFF01\uFF1F)\]}>"']+)`?/g

function rangesOverlap(
  left: { end: number; start: number },
  right: { end: number; start: number },
): boolean {
  return left.start < right.end && right.start < left.end
}

export function extractAssistantFileLinks(content: string): AssistantFileLink[] {
  const taggedRanges: Array<{ end: number; start: number }> = []
  const taggedFileNames = new Set<string>()

  FILE_TAG_REGEX.lastIndex = 0
  let tagMatch: RegExpExecArray | null
  while ((tagMatch = FILE_TAG_REGEX.exec(content)) !== null) {
    taggedRanges.push({
      end: tagMatch.index + tagMatch[0].length,
      start: tagMatch.index,
    })
    taggedFileNames.add((tagMatch[1] ?? "").trim())
  }

  const links: AssistantFileLink[] = []
  const seenFileNames = new Set(taggedFileNames)

  WORKSPACE_PATH_REGEX.lastIndex = 0
  let pathMatch: RegExpExecArray | null
  while ((pathMatch = WORKSPACE_PATH_REGEX.exec(content)) !== null) {
    const rawMatch = pathMatch[0]
    const fileName = (pathMatch[1] ?? "").trim()
    if (!fileName || seenFileNames.has(fileName)) {
      continue
    }

    const start = pathMatch.index + (rawMatch.startsWith("`") ? 1 : 0)
    const end = start + fileName.length
    const overlapsTag = taggedRanges.some((range) =>
      rangesOverlap(range, { end, start }),
    )
    if (overlapsTag) {
      continue
    }

    seenFileNames.add(fileName)
    links.push({ end, fileName, start })
  }

  return links
}

export function getAgentFileDisplayInfo(filePathOrName: string): AgentFileDisplayInfo {
  const normalized = filePathOrName.replace(/\\/g, "/")
  const lastSlashIndex = normalized.lastIndexOf("/")
  if (lastSlashIndex < 0) {
    return {
      directoryPath: "",
      displayName: normalized,
    }
  }

  return {
    directoryPath: normalized.slice(0, lastSlashIndex),
    displayName: normalized.slice(lastSlashIndex + 1),
  }
}

export function resolveAgentFileDownloadTarget(
  filePathOrName: string,
  activeConversationId?: number,
): AgentFileDownloadTarget {
  const normalized = filePathOrName.replace(/\\/g, "/")
  const lastSlashIndex = normalized.lastIndexOf("/")
  if (lastSlashIndex < 0) {
    return {
      conversationId: activeConversationId,
      directoryPath: "",
      resolvedFileName: normalized,
    }
  }

  return {
    conversationId: normalized.startsWith("/opt/workspace/")
      ? undefined
      : activeConversationId,
    directoryPath: normalized.slice(0, lastSlashIndex),
    resolvedFileName: normalized.slice(lastSlashIndex + 1),
  }
}
