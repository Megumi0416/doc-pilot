import { create } from 'zustand'
import type { ChatConversation, ChatMessage, UploadedFile, WorkspaceFile } from '@/types/chat'

interface ChatState {
  conversations: ChatConversation[]
  activeConversationId: string | null
  isStreaming: boolean
  pendingFiles: UploadedFile[]
  uploadingFiles: Set<string>
  abortControllerRef: AbortController | null

  // Actions
  createConversation: (conv: ChatConversation) => void
  syncConversations: (conversations: ChatConversation[]) => void
  setActiveConversation: (id: string | null) => void
  updateConversation: (id: string, updater: (conv: ChatConversation) => ChatConversation) => void
  removeConversation: (id: string) => void
  setStreaming: (streaming: boolean) => void
  addPendingFile: (file: UploadedFile) => void
  removePendingFile: (fileId: string) => void
  addUploadingFile: (id: string) => void
  removeUploadingFile: (id: string) => void
  setAbortController: (controller: AbortController | null) => void
  clearPendingFiles: () => void
  setConversationFiles: (conversationId: string, files: WorkspaceFile[]) => void
  upsertConversationFile: (conversationId: string, file: WorkspaceFile) => void

  // Message helpers
  updateMessages: (
    conversationId: string,
    updater: (messages: ChatMessage[]) => ChatMessage[],
  ) => void
}

export const useChatStore = create<ChatState>((set) => ({
  conversations: [],
  activeConversationId: null,
  isStreaming: false,
  pendingFiles: [],
  uploadingFiles: new Set(),
  abortControllerRef: null,

  createConversation: (conv) =>
    set((state) => ({
      conversations: state.conversations.some((c) => c.id === conv.id)
        ? state.conversations.map((c) =>
            c.id === conv.id
              ? {
                  ...conv,
                  messages: c.messages.length > 0 ? c.messages : conv.messages,
                  files: c.files ?? conv.files,
                  updatedAt: Math.max(c.updatedAt, conv.updatedAt),
                }
              : c,
          )
        : [...state.conversations, conv],
      activeConversationId: conv.id,
    })),

  syncConversations: (conversations) =>
    set((state) => {
      const incomingIds = new Set(conversations.map((conv) => conv.id))
      const existingById = new Map(state.conversations.map((conv) => [conv.id, conv]))
      const merged = conversations.map((conv) => {
        const existing = existingById.get(conv.id)
        if (!existing) return conv

        return {
          ...conv,
          messages: existing.messages,
          files: existing.files ?? conv.files,
          updatedAt: Math.max(existing.updatedAt, conv.updatedAt),
        }
      })
      const localOnly = state.conversations.filter(
        (conv) =>
          !incomingIds.has(conv.id) &&
          (conv.id === state.activeConversationId ||
            conv.messages.length > 0 ||
            (conv.files?.length ?? 0) > 0),
      )

      return { conversations: [...merged, ...localOnly] }
    }),

  setActiveConversation: (id) =>
    set({ activeConversationId: id }),

  updateConversation: (id, updater) =>
    set((state) => {
      let found = false
      const conversations = state.conversations.map((c) => {
        if (c.id !== id) return c
        found = true
        return updater({ ...c })
      })

      if (found) {
        return { conversations }
      }

      const now = Date.now()
      return {
        conversations: [
          ...conversations,
          updater({
            id,
            title: '新会话',
            messages: [],
            createdAt: now,
            updatedAt: now,
          }),
        ],
      }
    }),

  removeConversation: (id) =>
    set((state) => {
      const nextConvs = state.conversations.filter((c) => c.id !== id)
      return {
        conversations: nextConvs,
        activeConversationId:
          state.activeConversationId === id
            ? (nextConvs[0]?.id ?? null)
            : state.activeConversationId,
      }
    }),

  setStreaming: (streaming) => set({ isStreaming: streaming }),

  addPendingFile: (file) =>
    set((state) => ({ pendingFiles: [...state.pendingFiles, file] })),

  removePendingFile: (fileId) =>
    set((state) => ({
      pendingFiles: state.pendingFiles.filter((f) => f.id !== fileId),
    })),

  addUploadingFile: (id) =>
    set((state) => {
      const next = new Set(state.uploadingFiles)
      next.add(id)
      return { uploadingFiles: next }
    }),

  removeUploadingFile: (id) =>
    set((state) => {
      const next = new Set(state.uploadingFiles)
      next.delete(id)
      return { uploadingFiles: next }
    }),

  setAbortController: (controller) => set({ abortControllerRef: controller }),

  clearPendingFiles: () => set({ pendingFiles: [] }),

  setConversationFiles: (conversationId, files) =>
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === conversationId ? { ...c, files } : c,
      ),
    })),

  upsertConversationFile: (conversationId, file) =>
    set((state) => ({
      conversations: state.conversations.map((c) => {
        if (c.id !== conversationId) return c
        const files = c.files ?? []
        const nextFiles = files.some((existing) => existing.id === file.id)
          ? files.map((existing) => (existing.id === file.id ? file : existing))
          : [file, ...files]
        return { ...c, files: nextFiles }
      }),
    })),

  updateMessages: (conversationId, updater) =>
    set((state) => {
      let found = false
      const now = Date.now()
      const conversations = state.conversations.map((c) => {
        if (c.id !== conversationId) return c
        found = true
        return { ...c, messages: updater(c.messages), updatedAt: now }
      })

      if (found) {
        return { conversations }
      }

      return {
        conversations: [
          ...conversations,
          {
            id: conversationId,
            title: '新会话',
            messages: updater([]),
            createdAt: now,
            updatedAt: now,
          },
        ],
      }
    }),
}))
