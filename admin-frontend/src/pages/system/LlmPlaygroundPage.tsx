import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import type { FormEvent } from "react"
import {
  Bot,
  RefreshCw,
  SendHorizontal,
  Sparkles,
  Square,
  Trash2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import type { ChatMessage, ToolCallDelta, ToolCallItem } from "./agent-debug/agent-types"
import { MessageCard } from "./agent-debug/components/MessageCard"
import "./agent-debug/agent-debug.css"
import { listManagedLlmModelConfigs } from "./llm-management/llm-api"
import type { LlmModelConfigRecord } from "./llm-management/llm-types"
import { streamLlmPlaygroundChat } from "./llm-playground/llm-playground-api"

const STORAGE_KEY = "admin-llm-playground:v1"
const QUICK_PROMPTS = ["给我一段产品发布公告", "解释一下向量数据库如何工作", "写一个 Java DTO 示例"]

type PersistedState = {
  selectedModelConfigId?: number
  systemPrompt: string
  temperature: number
  messages: ChatMessage[]
}

function createUuidFallback(): string {
  const cryptoApi = globalThis.crypto
  if (cryptoApi?.randomUUID) {
    return cryptoApi.randomUUID()
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

function createId(prefix: string): string {
  return `${prefix}-${createUuidFallback()}`
}

function getInitialState(): PersistedState {
  if (typeof window === "undefined") {
    return { messages: [], systemPrompt: "", temperature: 1 }
  }

  const raw = window.localStorage.getItem(STORAGE_KEY)
  if (!raw) {
    return { messages: [], systemPrompt: "", temperature: 1 }
  }

  try {
    const parsed = JSON.parse(raw) as Partial<PersistedState>
    return {
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
      selectedModelConfigId:
        typeof parsed.selectedModelConfigId === "number"
          ? parsed.selectedModelConfigId
          : undefined,
      systemPrompt: typeof parsed.systemPrompt === "string" ? parsed.systemPrompt : "",
      temperature:
        typeof parsed.temperature === "number" && Number.isFinite(parsed.temperature)
          ? parsed.temperature
          : 1,
    }
  } catch {
    return { messages: [], systemPrompt: "", temperature: 1 }
  }
}

function withUpdatedMessage(
  messages: ChatMessage[],
  messageId: string,
  updater: (message: ChatMessage) => ChatMessage,
): ChatMessage[] {
  return messages.map((message) => (
    message.id === messageId ? updater(message) : message
  ))
}

function mergeToolCallDelta(
  toolCalls: ToolCallItem[],
  delta: ToolCallDelta,
  anchorOffset: number,
): ToolCallItem[] {
  const existingIndex = toolCalls.findIndex(
    (tool) =>
      (delta.id && tool.id === delta.id) || tool.streamIndex === delta.index,
  )
  const nextToolCalls = [...toolCalls]

  if (existingIndex === -1) {
    nextToolCalls.push({
      anchorOffset,
      argumentsText: delta.argumentsChunk ?? "",
      createdAt: Date.now(),
      id: delta.id || createId(`tool-${delta.index}`),
      name: delta.name || `tool #${delta.index + 1}`,
      source: "tool_call",
      status: "running",
      streamIndex: delta.index,
      updatedAt: Date.now(),
    })
    return nextToolCalls
  }

  const current = nextToolCalls[existingIndex]
  nextToolCalls[existingIndex] = {
    ...current,
    argumentsText: `${current.argumentsText}${delta.argumentsChunk ?? ""}`,
    anchorOffset: current.anchorOffset ?? anchorOffset,
    id: delta.id || current.id,
    name: delta.name || current.name,
    status: current.status === "complete" ? "complete" : "running",
    updatedAt: Date.now(),
  }

  return nextToolCalls
}

function completeToolCalls(toolCalls: ToolCallItem[]): ToolCallItem[] {
  return toolCalls.map((tool) =>
    tool.status === "running" || tool.status === "pending"
      ? { ...tool, status: "complete", updatedAt: Date.now() }
      : tool,
  )
}

function failToolCalls(toolCalls: ToolCallItem[]): ToolCallItem[] {
  return toolCalls.map((tool) =>
    tool.status === "running" || tool.status === "pending"
      ? { ...tool, status: "error", updatedAt: Date.now() }
      : tool,
  )
}

function buildPlaygroundMessages(messages: ChatMessage[]): Array<{ role: "assistant" | "user"; content: string }> {
  return messages
    .filter((message) => message.role === "assistant" || message.role === "user")
    .map((message) => ({
      content: message.content,
      role: message.role,
    }))
}

export default function LlmPlaygroundPage() {
  const { toast } = useToast()
  const initialState = useMemo(getInitialState, [])
  const [modelConfigs, setModelConfigs] = useState<LlmModelConfigRecord[]>([])
  const [loadingModels, setLoadingModels] = useState(false)
  const [selectedModelConfigId, setSelectedModelConfigId] = useState<number | undefined>(
    initialState.selectedModelConfigId,
  )
  const [systemPrompt, setSystemPrompt] = useState(initialState.systemPrompt)
  const [temperature, setTemperature] = useState(initialState.temperature)
  const [messages, setMessages] = useState<ChatMessage[]>(initialState.messages)
  const [input, setInput] = useState("")
  const [isStreaming, setIsStreaming] = useState(false)
  const [bannerMessage, setBannerMessage] = useState("")
  const abortRef = useRef<AbortController | null>(null)
  const bottomRef = useRef<HTMLDivElement | null>(null)

  const selectedModelConfig = useMemo(
    () => modelConfigs.find((item) => item.id === selectedModelConfigId) ?? null,
    [modelConfigs, selectedModelConfigId],
  )

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      messages,
      selectedModelConfigId,
      systemPrompt,
      temperature,
    }))
  }, [messages, selectedModelConfigId, systemPrompt, temperature])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })
  }, [messages, isStreaming])

  const loadModelConfigs = useCallback(async () => {
    setLoadingModels(true)
    try {
      const configs = await listManagedLlmModelConfigs({ enabled: "ENABLED" })
      setModelConfigs(configs)
      if (!selectedModelConfigId && configs[0]) {
        setSelectedModelConfigId(configs[0].id)
      }
    } catch (error) {
      toast({
        description: error instanceof Error ? error.message : undefined,
        title: "加载可用模型失败",
        variant: "destructive",
      })
    } finally {
      setLoadingModels(false)
    }
  }, [selectedModelConfigId, toast])

  useEffect(() => {
    void loadModelConfigs()
  }, [loadModelConfigs])

  function clearConversation() {
    if (isStreaming) {
      abortRef.current?.abort()
      abortRef.current = null
      setIsStreaming(false)
    }
    setMessages([])
    setBannerMessage("本地对话已清空。")
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const content = input.trim()
    if (!content || isStreaming) {
      return
    }
    if (!selectedModelConfig) {
      toast({ title: "请先选择一个已启用的模型配置", variant: "destructive" })
      return
    }

    const userMessage: ChatMessage = {
      content,
      createdAt: Date.now(),
      id: createId("user"),
      role: "user",
      toolCalls: [],
    }
    const assistantMessageId = createId("assistant")
    const assistantMessage: ChatMessage = {
      content: "",
      createdAt: Date.now(),
      id: assistantMessageId,
      model: selectedModelConfig.modelName,
      reasoning: "",
      role: "assistant",
      streaming: true,
      toolCalls: [],
    }
    const nextMessages = [...messages, userMessage, assistantMessage]

    setMessages(nextMessages)
    setInput("")
    setBannerMessage("")
    setIsStreaming(true)

    const abortController = new AbortController()
    abortRef.current = abortController
    let streamError = ""

    try {
      await streamLlmPlaygroundChat(
        {
          messages: buildPlaygroundMessages([...messages, userMessage]),
          modelConfigId: selectedModelConfig.id,
          signal: abortController.signal,
          systemPrompt: systemPrompt || undefined,
          temperature,
        },
        {
          onContentDelta: (delta) => {
            setMessages((current) =>
              withUpdatedMessage(current, assistantMessageId, (message) => ({
                ...message,
                content: `${message.content}${delta}`,
              })),
            )
          },
          onError: (message) => {
            streamError = message
          },
          onReasoningDelta: (delta) => {
            setMessages((current) =>
              withUpdatedMessage(current, assistantMessageId, (message) => ({
                ...message,
                reasoning: `${message.reasoning ?? ""}${delta}`,
              })),
            )
          },
          onToolCallDelta: (delta) => {
            setMessages((current) =>
              withUpdatedMessage(current, assistantMessageId, (message) => ({
                ...message,
                toolCalls: mergeToolCallDelta(message.toolCalls, delta, message.content.length),
              })),
            )
          },
        },
      )

      if (streamError) {
        throw new Error(streamError)
      }

      setMessages((current) =>
        withUpdatedMessage(current, assistantMessageId, (message) => ({
          ...message,
          content:
            message.content ||
            (message.toolCalls.length > 0 ? "工具调用已完成。" : "未返回可显示的文本内容。"),
          streaming: false,
          toolCalls: completeToolCalls(message.toolCalls),
        })),
      )
    } catch (error) {
      const wasAborted = abortController.signal.aborted
      setMessages((current) =>
        withUpdatedMessage(current, assistantMessageId, (message) => ({
          ...message,
          error: wasAborted
            ? "本次响应已停止。"
            : error instanceof Error
              ? error.message
              : "请求失败",
          streaming: false,
          toolCalls: failToolCalls(message.toolCalls),
        })),
      )
    } finally {
      if (abortRef.current === abortController) {
        abortRef.current = null
      }
      setIsStreaming(false)
    }
  }

  return (
    <div className="agent-debug-page">
      <div className="app-frame grid grid-cols-1 gap-0 lg:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="border-r bg-muted/20 p-4">
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold">模型 Playground</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                当前对话只保存在浏览器本地，不会写入数据库。
              </p>
            </div>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">参数设置</CardTitle>
                <CardDescription>选择模型并调整 system prompt 与 temperature</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-2">
                  <Label htmlFor="llm-playground-model">模型配置</Label>
                  <Select
                    onValueChange={(value) => setSelectedModelConfigId(Number(value))}
                    value={selectedModelConfigId ? String(selectedModelConfigId) : ""}
                  >
                    <SelectTrigger id="llm-playground-model">
                      <SelectValue placeholder={loadingModels ? "加载模型中..." : "请选择模型配置"} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {modelConfigs.map((item) => (
                          <SelectItem key={item.id} value={String(item.id)}>
                            {item.displayName} · {item.modelName}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>

                <div className="rounded-lg border bg-muted/30 px-3 py-2 text-sm">
                  <div className="font-medium">{selectedModelConfig?.provider || "未选择模型"}</div>
                  <div className="mt-1 text-muted-foreground">{selectedModelConfig?.baseUrl || "请选择一个已启用的模型配置"}</div>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="llm-playground-system">System Prompt</Label>
                  <Textarea
                    id="llm-playground-system"
                    onChange={(event) => setSystemPrompt(event.target.value)}
                    placeholder="可选，用于约束助手的行为和输出风格"
                    rows={6}
                    value={systemPrompt}
                  />
                </div>

                <div className="grid gap-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="llm-playground-temp">Temperature</Label>
                    <span className="text-sm text-muted-foreground">{temperature.toFixed(1)}</span>
                  </div>
                  <Slider
                    id="llm-playground-temp"
                    max={2}
                    min={0}
                    onValueChange={(value) => setTemperature(Number((value[0] ?? 1).toFixed(1)))}
                    step={0.1}
                    value={[temperature]}
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button disabled={loadingModels} onClick={() => void loadModelConfigs()} type="button" variant="outline">
                    <RefreshCw className={`mr-2 h-4 w-4 ${loadingModels ? "animate-spin" : ""}`} />
                    刷新模型
                  </Button>
                  <Button onClick={clearConversation} type="button" variant="outline">
                    <Trash2 className="mr-2 h-4 w-4" />
                    清空对话
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </aside>

        <main className="flex min-h-0 flex-col bg-background">
          <header className="flex items-center justify-between border-b px-6 py-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Bot className="h-5 w-5 text-muted-foreground" />
                <h1 className="truncate text-lg font-semibold">
                  {selectedModelConfig?.displayName || "请选择模型配置"}
                </h1>
              </div>
              <p className="mt-1 truncate text-sm text-muted-foreground">
                {selectedModelConfig
                  ? `${selectedModelConfig.modelName} · ${selectedModelConfig.protocolType}`
                  : "模型中心里的已启用配置会出现在这里"}
              </p>
            </div>
            {bannerMessage ? (
              <div className="rounded-full border px-3 py-1 text-sm text-muted-foreground">
                {bannerMessage}
              </div>
            ) : null}
          </header>

          <section className="min-h-0 flex-1 overflow-y-auto px-4 py-6">
            <div className="mx-auto flex max-w-4xl flex-col gap-4">
              {messages.length === 0 ? (
                <div className="grid place-items-center rounded-2xl border border-dashed px-6 py-16 text-center">
                  <div className="space-y-4">
                    <div className="inline-flex rounded-full bg-muted px-4 py-2 text-sm text-muted-foreground">
                      <Sparkles className="mr-2 h-4 w-4" />
                      Admin Playground
                    </div>
                    <h2 className="text-2xl font-semibold">开始测试你的模型配置</h2>
                    <p className="max-w-2xl text-sm text-muted-foreground">
                      这里不会保存数据库会话。选择左侧模型配置后，就可以直接验证不同 provider、协议和 system prompt 的真实效果。
                    </p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {QUICK_PROMPTS.map((prompt) => (
                        <Button key={prompt} onClick={() => setInput(prompt)} type="button" variant="outline">
                          {prompt}
                        </Button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                messages.map((message) => (
                  <MessageCard key={message.id} message={message} />
                ))
              )}
              <div ref={bottomRef} />
            </div>
          </section>

          <footer className="border-t bg-background px-4 py-4">
            <div className="mx-auto max-w-4xl">
              <form className="space-y-3" onSubmit={handleSubmit}>
                <Textarea
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault()
                      void handleSubmit(event as unknown as FormEvent<HTMLFormElement>)
                    }
                  }}
                  placeholder="输入你想测试的问题，Shift + Enter 换行"
                  rows={4}
                  value={input}
                />
                <div className="flex items-center justify-between gap-3">
                  <div className="text-sm text-muted-foreground">
                    {selectedModelConfig
                      ? `当前模型：${selectedModelConfig.displayName}`
                      : "请先选择一个已启用的模型配置"}
                  </div>
                  {isStreaming ? (
                    <Button onClick={() => abortRef.current?.abort()} type="button" variant="outline">
                      <Square className="mr-2 h-4 w-4" />
                      停止生成
                    </Button>
                  ) : (
                    <Button disabled={!input.trim() || !selectedModelConfig} type="submit">
                      <SendHorizontal className="mr-2 h-4 w-4" />
                      发送
                    </Button>
                  )}
                </div>
              </form>
            </div>
          </footer>
        </main>
      </div>
    </div>
  )
}
