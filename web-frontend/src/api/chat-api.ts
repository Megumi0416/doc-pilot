import { customInstance } from './custom-instance'
import { getAuthSession } from '@/utils/auth-session'
import type { ConversationSummary, WebCreditUsageVO, WorkspaceFile } from '@/types/chat'

// ========== Response Wrapper ==========

interface ApiResponse<T> {
  code?: number
  message?: string
  data?: T
}

async function readResponseError(response: Response, fallback: string): Promise<string> {
  const contentType = response.headers.get('content-type') ?? ''
  if (contentType.includes('application/json')) {
    try {
      const payload = (await response.json()) as ApiResponse<unknown>
      return payload.message || fallback
    } catch {
      return fallback
    }
  }
  try {
    const text = await response.text()
    return text || fallback
  } catch {
    return fallback
  }
}

// ========== Conversation CRUD ==========

export async function listConversations(): Promise<ConversationSummary[]> {
  const response = await customInstance<ApiResponse<ConversationSummary[]>>({
    url: '/api/v1/agent/conversations',
    method: 'GET',
  })
  if (response.code !== 200) throw new Error(response.message || '获取会话列表失败')
  return response.data ?? []
}

export async function createConversation(data: { title?: string } = {}): Promise<ConversationSummary> {
  const response = await customInstance<ApiResponse<ConversationSummary>>({
    url: '/api/v1/agent/conversation/create',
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
    totalCreditUsage?: WebCreditUsageVO
    totalCredits?: number | string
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
      usageStatus?: string
      inputTokens?: number
      outputTokens?: number
      totalTokens?: number
      cacheReadTokens?: number
      cacheWriteTokens?: number
      reasoningTokens?: number
      contextLength?: number
      contextUsagePercent?: number
      turnCreditUsage?: WebCreditUsageVO
      conversationCreditUsage?: WebCreditUsageVO
      creditUsageStatus?: string
      errorMessage?: string
      files?: Array<{
        filename: string
        displayName: string
      }>
      createTime?: string
    }>
    createTime?: string
  }>>({
    url: '/api/v1/agent/conversation/detail',
    method: 'GET',
    params: { conversationId: id },
  })
  if (response.code !== 200) throw new Error(response.message || '获取会话详情失败')
  if (!response.data) throw new Error('获取会话详情失败')
  return response.data
}

export async function deleteConversation(id: string): Promise<void> {
  const response = await customInstance<ApiResponse<unknown>>({
    url: '/api/v1/agent/conversation/delete',
    method: 'POST',
    params: { conversationId: id },
  })
  if (response.code !== 200) throw new Error(response.message || '删除会话失败')
}

// ========== Streaming Chat ==========

export async function streamChat(
  conversationId: string,
  message: string,
  signal?: AbortSignal,
  onChunk?: (event: string, data: unknown) => void,
) {
  const session = getAuthSession()
  const response = await fetch('/api/v1/agent/chat/stream', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(session?.accessToken ? { Authorization: `Bearer ${session.accessToken}` } : {}),
    },
    body: JSON.stringify({ conversationId, message }),
    signal,
  })

  if (!response.ok) {
    throw new Error(await readResponseError(response, `流式请求失败: ${response.status}`))
  }

  const contentType = response.headers.get('content-type') ?? ''
  if (contentType.includes('application/json')) {
    const payload = (await response.json()) as ApiResponse<unknown>
    if (payload.code !== 200) {
      throw new Error(payload.message || '流式请求失败')
    }
    throw new Error('流式请求返回格式错误')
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

export async function listWorkspaceFiles(conversationId: string): Promise<WorkspaceFile[]> {
  const response = await customInstance<ApiResponse<WorkspaceFile[]>>({
    url: '/api/v1/agent/files',
    method: 'GET',
    params: { conversationId },
  })
  if (response.code !== 200) throw new Error(response.message || '获取文件列表失败')
  return response.data ?? []
}

export async function uploadWorkspaceFile(
  conversationId: string,
  file: File,
): Promise<WorkspaceFile> {
  const formData = new FormData()
  formData.append('conversationId', conversationId)
  formData.append('file', file)

  const response = await customInstance<ApiResponse<WorkspaceFile>>({
    url: '/api/v1/agent/files/upload',
    method: 'POST',
    data: formData,
  })
  if (response.code !== 200) throw new Error(response.message || '文件上传失败')
  if (!response.data) throw new Error('文件上传失败')
  return response.data
}

export async function downloadWorkspaceFile(
  conversationId: string,
  filename: string,
) {
  const session = getAuthSession()
  const url = new URL('/api/v1/agent/files/download', window.location.origin)
  url.searchParams.set('conversationId', conversationId)
  url.searchParams.set('filename', filename)

  const response = await fetch(url.toString(), {
    headers: {
      ...(session?.accessToken ? { Authorization: `Bearer ${session.accessToken}` } : {}),
    },
  })

  if (!response.ok) {
    throw new Error(await readResponseError(response, '文件下载失败'))
  }

  const blob = await response.blob()
  const blobUrl = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = blobUrl
  a.download = filename.split('/').pop() || filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(blobUrl)
}
