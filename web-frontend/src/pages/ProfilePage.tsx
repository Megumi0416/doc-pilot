import { useOutletContext } from 'react-router-dom'
import {
  UserIcon,
  MailIcon,
  PhoneIcon,
  ShieldIcon,
  CalendarIcon,
  EditIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import type { WebUserVO } from '@/api/generated/model'

interface WorkspaceContext {
  user?: WebUserVO
}

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string | undefined
}) {
  return (
    <div className="flex items-center gap-4 py-4">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent">
        <Icon className="size-5 text-muted-foreground" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="mt-0.5 truncate text-sm font-medium text-foreground">
          {value || '未设置'}
        </p>
      </div>
    </div>
  )
}

export function ProfilePage() {
  const { user } = useOutletContext<WorkspaceContext>()

  const userInitial = user?.nickname?.charAt(0) ?? user?.username?.charAt(0) ?? 'U'
  const displayName = user?.nickname ?? user?.username ?? '用户'

  return (
    <div className="flex flex-1 flex-col overflow-auto">
      <div className="mx-auto w-full max-w-3xl px-6 pb-12 pt-10 sm:px-10 lg:px-12">
        <div className="mb-8">
          <h1 className="font-display text-3xl font-bold text-foreground">个人中心</h1>
          <p className="mt-2 text-base text-muted-foreground">管理你的账户信息和偏好设置</p>
        </div>

        <div className="rounded-2xl border border-border bg-card shadow-sm">
          <div className="relative overflow-hidden rounded-t-2xl bg-gradient-to-br from-primary/10 via-ring/5 to-accent px-8 pb-8 pt-10">
            <div className="absolute inset-0 opacity-[0.03]" style={{
              backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E\")",
              backgroundRepeat: 'repeat',
              backgroundSize: '256px 256px',
            }} />
            <div className="relative flex items-end gap-5">
              <Avatar className="size-20 ring-4 ring-card">
                <AvatarImage src={user?.avatar} alt={displayName} />
                <AvatarFallback className="bg-primary text-2xl font-bold text-primary-foreground">
                  {userInitial}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1 pb-1">
                <div className="flex items-center gap-3">
                  <h2 className="truncate text-2xl font-bold text-foreground">{displayName}</h2>
                  <Badge variant="secondary" className="shrink-0">普通用户</Badge>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {user?.email ?? '暂无邮箱'}
                </p>
              </div>
              <Button variant="outline" size="sm" className="shrink-0 gap-1.5">
                <EditIcon className="size-3.5" />
                编辑资料
              </Button>
            </div>
          </div>

          <div className="px-8 py-2">
            <h3 className="mb-1 mt-4 text-sm font-semibold text-foreground">基本信息</h3>

            <InfoRow icon={UserIcon} label="用户名" value={user?.username} />
            <Separator />
            <InfoRow icon={UserIcon} label="昵称" value={user?.nickname} />
            <Separator />
            <InfoRow icon={MailIcon} label="邮箱" value={user?.email} />
            <Separator />
            <InfoRow icon={PhoneIcon} label="手机号" value={user?.phone} />
          </div>

          <div className="px-8 pb-6 pt-2">
            <h3 className="mb-1 mt-4 text-sm font-semibold text-foreground">账户安全</h3>

            <div className="flex items-center gap-4 py-4">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent">
                <ShieldIcon className="size-5 text-muted-foreground" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">登录密码</p>
                <p className="mt-0.5 text-sm font-medium text-foreground">********</p>
              </div>
              <Button variant="ghost" size="sm" className="text-muted-foreground">
                修改密码
              </Button>
            </div>
            <Separator />
            <div className="flex items-center gap-4 py-4">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent">
                <CalendarIcon className="size-5 text-muted-foreground" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">账户状态</p>
                <p className="mt-0.5 text-sm font-medium text-foreground">正常</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
