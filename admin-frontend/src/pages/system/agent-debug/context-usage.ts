import type { ChatMessage, UsageStats } from "./agent-types"

export type ContextUsageSnapshot = {
  contextLength?: number
  usagePercent?: number
  usedTokens?: number
}

export function getMessageResponseUsage(
  message?: ChatMessage | null,
): UsageStats | undefined {
  return parseResponseUsage(message?.rawStreamResponseUsageJson) ?? message?.usage
}

export function getContextUsageSnapshot(message?: ChatMessage | null): ContextUsageSnapshot {
  const contextLength = message?.contextLength
  const usagePercent = message?.contextUsagePercent
  const usedTokens =
    contextLength != null && usagePercent != null
      ? Math.round((contextLength * usagePercent) / 100)
      : undefined

  return { contextLength, usagePercent, usedTokens }
}

function parseResponseUsage(rawUsageJson?: string): UsageStats | undefined {
  if (!rawUsageJson) return undefined
  try {
    const root = JSON.parse(rawUsageJson) as Record<string, unknown>
    if (!root || typeof root !== "object") return undefined

    const promptTokens = readNumber(root.input_tokens) ?? readNumber(root.prompt_tokens)
    const completionTokens = readNumber(root.output_tokens) ?? readNumber(root.completion_tokens)
    const totalTokens = readNumber(root.total_tokens)

    if (promptTokens == null && completionTokens == null && totalTokens == null) {
      return undefined
    }

    return {
      completionTokens: completionTokens ?? 0,
      promptTokens: promptTokens ?? 0,
      totalTokens: totalTokens ?? (promptTokens ?? 0) + (completionTokens ?? 0),
    }
  } catch {
    return undefined
  }
}

function readNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined
}
