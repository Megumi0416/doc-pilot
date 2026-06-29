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
      conversations: [...state.conversations, conv],
      activeConversationId: conv.id,
    })),

  setActiveConversation: (id) =>
    set({ activeConversationId: id }),

  updateConversation: (id, updater) =>
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === id ? updater({ ...c }) : c,
      ),
    })),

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
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === conversationId ? { ...c, messages: updater(c.messages) } : c,
      ),
    })),
}))
