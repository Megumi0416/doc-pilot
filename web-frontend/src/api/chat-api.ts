import { customInstance } from './custom-instance'
import { getAuthSession } from '@/utils/auth-session'
import type { ConversationSummary } from '@/types/chat'

// ========== Response Wrapper ==========

interface ApiResponse<T> {
  code?: number
  message?: string
  data?: T
}

// ========== Conversation CRUD ==========

export async function listConversations(): Promise<ConversationSummary[]> {
  const response = await customInstance<ApiResponse<ConversationSummary[]>>({
    url: '/api/v1/conversations',
    method: 'GET',
  })
  if (response.code !== 200) throw new Error(response.message || '获取会话列表失败')
  return response.data ?? []
}

export async function createConversation(data: {
  title?: string
  agentInstanceId: string
  model?: string
}): Promise<ConversationSummary> {
  const response = await customInstance<ApiResponse<ConversationSummary>>({
    url: '/api/v1/conversations',
    method: 'POST',
    data,
  })
  if (response.code !== 200) throw new Error(response.message || '创建会话失败')
  if (!response.data) throw new Error('创建会话失败')
  return response.data
}

export async function getConversationDetail(id: string) {
  const response = await customInstance<ApiResponse<{
    id: number
    title: string
    model?: string
    apiMode?: string
    latestResponseId?: string
    messages: Array<{
      id: number
      role: string
      content: string
      reasoningContent?: string
      toolCalls?: Array<{
        anchorOffset?: number
        id: string
        name: string
        preview?: string
        argumentsText: string
        createdAt: number
        updatedAt: number
        source: string
        status: string
        streamIndex?: number
      }>
      model?: string
      apiMode?: string
      responseId?: string
      previousResponseId?: string
      responseStatus?: string
      inputTokens?: number
      outputTokens?: number
      totalTokens?: number
      cacheReadTokens?: number
      cacheWriteTokens?: number
      reasoningTokens?: number
      contextLength?: number
      contextUsagePercent?: number
      errorMessage?: string
      createTime?: string
    }>
    createTime?: string
  }>>({
    url: `/api/v1/conversations/${id}`,
    method: 'GET',
  })
  if (response.code !== 200) throw new Error(response.message || '获取会话详情失败')
  if (!response.data) throw new Error('获取会话详情失败')
  return response.data
}

export async function deleteConversation(id: string): Promise<void> {
  const response = await customInstance<ApiResponse<unknown>>({
    url: `/api/v1/conversations/${id}/delete`,
    method: 'POST',
  })
  if (response.code !== 200) throw new Error(response.message || '删除会话失败')
}

// ========== Streaming Chat ==========

export async function streamChat(
  conversationId: string,
  message: string,
  model?: string,
  signal?: AbortSignal,
  onChunk?: (event: string, data: unknown) => void,
) {
  const session = getAuthSession()
  const response = await fetch('/api/v1/chat/stream', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(session?.accessToken ? { Authorization: `Bearer ${session.accessToken}` } : {}),
    },
    body: JSON.stringify({ conversationId, message, model }),
    signal,
  })

  if (!response.ok) {
    throw new Error(`流式请求失败: ${response.status}`)
  }

  if (!response.body) {
    throw new Error('响应体为空')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const parts = buffer.split('\n\n')
      buffer = parts.pop() ?? ''

      for (const part of parts) {
        if (!part.trim()) continue
        const lines = part.split('\n')
        let eventName = 'message'
        let dataStr = ''

        for (const line of lines) {
          if (line.startsWith('event:')) {
            eventName = line.slice(6).trim()
          } else if (line.startsWith('data:')) {
            dataStr = line.slice(5).trim()
          }
        }

        if (!dataStr || dataStr === '[DONE]') {
          if (dataStr === '[DONE]' && onChunk) {
            onChunk('done', null)
          }
          continue
        }

        try {
          const data = JSON.parse(dataStr)
          onChunk?.(eventName, data)
        } catch {
          // Skip malformed JSON
        }
      }
    }
  } finally {
    reader.releaseLock()
  }
}

// ========== File Transfer ==========

export async function uploadWorkspaceFile(
  agentInstanceId: number,
  file: File,
  targetPath?: string,
  overwrite?: boolean,
): Promise<{ filename: string; path: string; size: number }> {
  const formData = new FormData()
  formData.append('agentInstanceId', String(agentInstanceId))
  formData.append('file', file)
  if (targetPath) formData.append('target_path', targetPath)
  if (overwrite !== undefined) formData.append('overwrite', String(overwrite))

  const response = await customInstance<ApiResponse<{
    filename: string
    path: string
    size: number
  }>>({
    url: '/api/v1/workspace/files/upload',
    method: 'POST',
    data: formData,
  })
  if (response.code !== 200) throw new Error(response.message || '文件上传失败')
  if (!response.data) throw new Error('文件上传失败')
  return response.data
}

export async function downloadWorkspaceFile(
  agentInstanceId: number,
  path: string,
  fileName: string,
) {
  const session = getAuthSession()
  const url = new URL('/api/v1/workspace/files/download', window.location.origin)
  url.searchParams.set('agentInstanceId', String(agentInstanceId))
  url.searchParams.set('path', path)
  url.searchParams.set('file_name', fileName)

  const response = await fetch(url.toString(), {
    headers: {
      ...(session?.accessToken ? { Authorization: `Bearer ${session.accessToken}` } : {}),
    },
  })

  if (!response.ok) {
    throw new Error('文件下载失败')
  }

  const blob = await response.blob()
  const blobUrl = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = blobUrl
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(blobUrl)
}
