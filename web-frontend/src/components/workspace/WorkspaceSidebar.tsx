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
import logoSrc from '@/assets/logo.png'

const MOCK_RECENT_FILES = [
  { id: '1', name: '省医院食堂施工招标文件2...', size: '240.7KB', initial: 'W' },
  { id: '2', name: '项目需求分析报告.pdf', size: '1.2MB', initial: 'P' },
  { id: '3', name: '技术方案设计文档.docx', size: '856KB', initial: 'T' },
]

interface WorkspaceSidebarProps {
  user?: WebUserVO
  onLogout: () => void
  isLoggingOut: boolean
  creditBalance?: number | null
  isCreditLoading?: boolean
  onRefreshCredit?: () => void
}

function formatCreditBalance(value?: number | null) {
  if (value == null) {
    return '--'
  }

  return new Intl.NumberFormat('zh-CN').format(value)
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

  const userInitial = user?.nickname?.charAt(0) ?? user?.username?.charAt(0) ?? 'U'
  const displayName = user?.nickname ?? user?.username ?? '用户'
  const userCardSubtitle =
    user?.email?.trim() ||
    (user?.username && user.username !== displayName ? `@${user.username}` : '当前登录账号')
  const menuSubtitle =
    user?.email?.trim() || (user?.username ? `@${user.username}` : '当前登录账号')
  const formattedCreditBalance = formatCreditBalance(creditBalance)

  const isActive = (path: string) => location.pathname === path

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
          onClick={() => navigate('/workspace')}
        >
          <PlusIcon className="size-4" />
          <span>新建解析</span>
        </Button>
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
            最近文件
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <ScrollArea className="flex-1">
              <div className="flex flex-col gap-0.5">
                {MOCK_RECENT_FILES.map((file) => (
                  <button
                    key={file.id}
                    className="flex items-start gap-2.5 rounded-md px-2 py-2 text-left transition-colors hover:bg-accent"
                  >
                    <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded bg-muted text-xs font-medium text-muted-foreground">
                      {file.initial}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-foreground">{file.name}</p>
                      <p className="text-xs text-muted-foreground">{file.size}</p>
                    </div>
                  </button>
                ))}
              </div>
            </ScrollArea>
          </SidebarGroupContent>
        </SidebarGroup>

        <div className="px-4 pb-2">
          <button className="flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground">
            <ClockIcon className="size-3" />
            <span>已过期 (1)</span>
            <ArrowRightIcon className="size-3" />
          </button>
        </div>
      </SidebarContent>

      <SidebarFooter className="p-3">
        <div className="mb-2 rounded-2xl border border-amber-200/70 bg-gradient-to-br from-amber-50 via-white to-orange-50 px-3 py-3 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.24em] text-amber-700">
                <SparklesIcon className="size-3.5" />
                积分余额
              </p>
              <p className="mt-1 text-lg font-semibold text-slate-900">
                {isCreditLoading ? '刷新中...' : `${formattedCreditBalance} 积分`}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onRefreshCredit}
                disabled={!onRefreshCredit || isCreditLoading}
                className="flex size-8 items-center justify-center rounded-full border border-amber-200 bg-white/80 text-amber-700 transition-colors hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
                aria-label="刷新积分"
              >
                <RefreshCwIcon className={`size-3.5 ${isCreditLoading ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => navigate('/workspace/recharge')}
                className="rounded-full bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-800"
              >
                + 充值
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
