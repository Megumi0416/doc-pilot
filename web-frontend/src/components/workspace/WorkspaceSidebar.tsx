import { useState, type MouseEvent } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  PlusIcon,
  FileTextIcon,
  StarIcon,
  SettingsIcon,
  LogOutIcon,
  ChevronLeftIcon,
  ClockIcon,
  ArrowRightIcon,
  UserIcon,
  ChevronsUpDownIcon,
  SparklesIcon,
  RefreshCwIcon,
  Trash2Icon,
} from 'lucide-react'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  useSidebar,
} from '@/components/ui/sidebar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import type { WebUserVO } from '@/api/generated/model'
import {
  createConversation as createRemoteConversation,
  deleteConversation as deleteRemoteConversation,
} from '@/api/chat-api'
import { useChatStore } from '@/store/chat-store'
import type { ChatConversation } from '@/types/chat'
import { formatCreditAmount } from '@/utils/credit-format'
import logoSrc from '@/assets/logo.png'

const CONVERSATIONS_SHOWN = 10

interface WorkspaceSidebarProps {
  user?: WebUserVO
  onLogout: () => void
  isLoggingOut: boolean
  creditBalance?: number | string | null
  isCreditLoading?: boolean
  onRefreshCredit?: () => void
}

export function WorkspaceSidebar({
  user,
  onLogout,
  isLoggingOut,
  creditBalance,
  isCreditLoading = false,
  onRefreshCredit,
}: WorkspaceSidebarProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const { toggleSidebar } = useSidebar()
  const conversations = useChatStore((state) => state.conversations)
  const activeConversationId = useChatStore((state) => state.activeConversationId)
  const storeCreateConversation = useChatStore((state) => state.createConversation)
  const removeConversation = useChatStore((state) => state.removeConversation)
  const [isCreatingConversation, setIsCreatingConversation] = useState(false)
  const [createConversationError, setCreateConversationError] = useState<string | null>(null)
  const [deletingConversationId, setDeletingConversationId] = useState<string | null>(null)
  const [deleteConversationError, setDeleteConversationError] = useState<string | null>(null)

  const userInitial = user?.nickname?.charAt(0) ?? user?.username?.charAt(0) ?? 'U'
  const displayName = user?.nickname ?? user?.username ?? '用户'
  const userCardSubtitle =
    user?.email?.trim() ||
    (user?.username && user.username !== displayName ? `@${user.username}` : '当前登录账号')
  const menuSubtitle =
    user?.email?.trim() || (user?.username ? `@${user.username}` : '当前登录账号')
  const formattedCreditBalance = formatCreditAmount(creditBalance)
  const sortedConversations = [...conversations].sort((a, b) => b.updatedAt - a.updatedAt)
  const shownConversations = sortedConversations.slice(0, CONVERSATIONS_SHOWN)

  const isActive = (path: string) => location.pathname === path

  async function handleCreateConversation() {
    if (isCreatingConversation) return

    setIsCreatingConversation(true)
    setCreateConversationError(null)
    try {
      const summary = await createRemoteConversation()
      const createTime = summary.createdAt ?? summary.createTime
      const conv: ChatConversation = {
        id: String(summary.id),
        title: summary.title,
        messages: [],
        createdAt: createTime ? new Date(createTime).getTime() : Date.now(),
        updatedAt: Date.now(),
        model: summary.model,
        latestResponseId: summary.latestResponseId,
        totalCreditUsage: summary.totalCreditUsage,
        totalCredits: summary.totalCredits,
      }
      storeCreateConversation(conv)
      navigate(`/workspace/chat/${conv.id}`)
    } catch (error) {
      setCreateConversationError(error instanceof Error ? error.message : '创建解析失败')
    } finally {
      setIsCreatingConversation(false)
    }
  }

  async function handleDeleteConversation(
    event: MouseEvent<HTMLButtonElement>,
    conversation: ChatConversation,
  ) {
    event.stopPropagation()

    if (deletingConversationId) return
    const confirmed = window.confirm(`确定删除“${conversation.title || '新会话'}”吗？`)
    if (!confirmed) return

    setDeletingConversationId(conversation.id)
    setDeleteConversationError(null)
    try {
      await deleteRemoteConversation(conversation.id)
      const nextConversation = sortedConversations.find((conv) => conv.id !== conversation.id)
      removeConversation(conversation.id)

      const isCurrentRoute = location.pathname === `/workspace/chat/${conversation.id}`
      if (isCurrentRoute || activeConversationId === conversation.id) {
        if (nextConversation) {
          navigate(`/workspace/chat/${nextConversation.id}`, { replace: true })
        } else {
          navigate('/workspace', { replace: true })
        }
      }
    } catch (error) {
      setDeleteConversationError(error instanceof Error ? error.message : '删除解析失败')
    } finally {
      setDeletingConversationId(null)
    }
  }

  return (
    <Sidebar collapsible="offcanvas" className="border-r border-border">
      <SidebarHeader className="p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src={logoSrc} alt="Doc Pilot" className="h-8 w-auto" />
            <span className="text-base font-semibold text-foreground">Doc Pilot</span>
          </div>
          <button
            onClick={toggleSidebar}
            className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <ChevronLeftIcon className="size-4" />
          </button>
        </div>
      </SidebarHeader>

      <div className="px-3 pb-1">
        <Button
          className="w-full justify-start gap-2 border border-ring/30 bg-ring/5 text-ring hover:bg-ring/10"
          variant="ghost"
          size="default"
          disabled={isCreatingConversation}
          onClick={() => void handleCreateConversation()}
        >
          <PlusIcon className={`size-4 ${isCreatingConversation ? 'animate-spin' : ''}`} />
          <span>{isCreatingConversation ? '创建中...' : '新建解析'}</span>
        </Button>
        {createConversationError ? (
          <p className="mt-1.5 text-xs text-destructive">{createConversationError}</p>
        ) : null}
      </div>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip="任务管理"
                  isActive={isActive('/workspace/tasks')}
                >
                  <FileTextIcon />
                  <span>任务管理</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip="我的收藏"
                  isActive={isActive('/workspace/favorites')}
                >
                  <StarIcon />
                  <span>我的收藏</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        <SidebarGroup className="flex-1">
          <SidebarGroupLabel className="text-xs text-muted-foreground">
            最近解析
          </SidebarGroupLabel>
          <SidebarGroupContent>
            {deleteConversationError ? (
              <p className="px-2 pb-1 text-xs text-destructive">{deleteConversationError}</p>
            ) : null}
            <ScrollArea className="flex-1">
              <div className="flex flex-col gap-0.5">
                {shownConversations.map((conv) => {
                  const isDeleting = deletingConversationId === conv.id
                  const isCurrent = location.pathname === `/workspace/chat/${conv.id}`

                  return (
                    <div
                      key={conv.id}
                      className={`group flex w-full items-start rounded-md transition-colors ${
                        isCurrent ? 'bg-accent text-accent-foreground' : 'hover:bg-accent'
                      }`}
                    >
                      <button
                        className="grid min-w-0 flex-1 grid-cols-[1.5rem_minmax(0,1fr)] items-start gap-2.5 rounded-md py-2 pl-2 pr-1 text-left"
                        onClick={() => navigate(`/workspace/chat/${conv.id}`)}
                        type="button"
                      >
                        <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded bg-muted text-xs font-medium text-muted-foreground">
                          {conv.title?.charAt(0) ?? '新'}
                        </span>
                        <div className="min-w-0 pr-1">
                          <p className="truncate text-sm text-foreground">
                            {conv.title || '新会话'}
                          </p>
                        </div>
                      </button>
                      <Popover>
                        <PopoverTrigger asChild>
                          <button
                            type="button"
                            title="更多"
                            aria-label={`${conv.title || '新会话'}更多操作`}
                            disabled={Boolean(deletingConversationId)}
                            onClick={(event) => event.stopPropagation()}
                            className="mr-2 mt-1 flex h-7 w-8 shrink-0 items-center justify-center rounded-md bg-background/40 text-base font-semibold leading-none text-foreground/80 shadow-none outline-none transition hover:bg-muted hover:text-foreground focus:bg-muted focus:text-foreground focus-visible:outline-none focus-visible:ring-0 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            ...
                          </button>
                        </PopoverTrigger>
                        <PopoverContent
                          side="right"
                          align="start"
                          sideOffset={8}
                          className="w-52 rounded-xl border-border bg-background p-1.5 shadow-lg outline-none ring-0 focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <button
                            type="button"
                            disabled={Boolean(deletingConversationId)}
                            onClick={(event) => void handleDeleteConversation(event, conv)}
                            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-destructive transition-colors hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Trash2Icon className={`size-4 ${isDeleting ? 'animate-pulse' : ''}`} />
                            <span>删除此对话</span>
                          </button>
                        </PopoverContent>
                      </Popover>
                    </div>
                  )
                })}
              </div>
            </ScrollArea>
          </SidebarGroupContent>
        </SidebarGroup>

        <div className="px-4 pb-2">
          <button className="flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground">
            <ClockIcon className="size-3" />
            <span>已过期 (0)</span>
            <ArrowRightIcon className="size-3" />
          </button>
        </div>
      </SidebarContent>

      <SidebarFooter className="p-3">
        <div className="mb-2 rounded-xl border border-amber-200/80 bg-gradient-to-br from-amber-50 via-white to-orange-50 px-3 py-3 shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-amber-700">
                <SparklesIcon className="size-3.5 shrink-0" />
                <span>积分余额</span>
              </p>
              <p className="mt-1 flex items-baseline gap-1 whitespace-nowrap text-slate-950">
                <span className="text-2xl font-semibold leading-none tabular-nums tracking-tight">
                  {isCreditLoading ? '--' : formattedCreditBalance}
                </span>
                <span className="text-xs font-medium text-slate-600">积分</span>
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={onRefreshCredit}
                disabled={!onRefreshCredit || isCreditLoading}
                className="flex size-7 items-center justify-center rounded-full border border-amber-200 bg-white/80 text-amber-700 transition-colors hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
                aria-label="刷新积分"
              >
                <RefreshCwIcon className={`size-3 ${isCreditLoading ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => navigate('/workspace/recharge')}
                className="rounded-full bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-800"
              >
                充值
              </button>
            </div>
          </div>
        </div>

        <Popover>
          <PopoverTrigger asChild>
            <button className="flex w-full items-center gap-2 rounded-xl border border-border bg-card px-3 py-2.5 text-left shadow-sm transition-colors hover:bg-accent">
              <Avatar className="size-8">
                <AvatarImage src={user?.avatar} alt={displayName} />
                <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                  {userInitial}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">{displayName}</p>
                <p className="truncate text-xs text-muted-foreground">{userCardSubtitle}</p>
              </div>
              <ChevronsUpDownIcon className="size-4 shrink-0 text-muted-foreground" />
            </button>
          </PopoverTrigger>

          <PopoverContent
            side="top"
            align="start"
            sideOffset={8}
            className="w-[var(--radix-popover-trigger-width)] gap-1 p-1.5"
          >
            <div className="px-2.5 py-1.5">
              <p className="text-sm font-medium text-foreground">{displayName}</p>
              <p className="truncate text-xs text-muted-foreground">{menuSubtitle}</p>
            </div>
            <Separator />
            <div className="flex flex-col gap-0.5">
              <button
                onClick={() => navigate('/workspace/profile')}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-foreground transition-colors hover:bg-accent"
              >
                <UserIcon className="size-4 text-muted-foreground" />
                个人中心
              </button>
              <button
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-foreground transition-colors hover:bg-accent"
              >
                <SettingsIcon className="size-4 text-muted-foreground" />
                设置
              </button>
              <Separator />
              <button
                onClick={onLogout}
                disabled={isLoggingOut}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-foreground transition-colors hover:bg-accent disabled:opacity-50"
              >
                <LogOutIcon className="size-4 text-muted-foreground" />
                {isLoggingOut ? '退出中...' : '退出登录'}
              </button>
            </div>
          </PopoverContent>
        </Popover>
      </SidebarFooter>
    </Sidebar>
  )
}
