import { type ChangeEvent, type FormEvent, useEffect, useRef, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  UserIcon,
  MailIcon,
  PhoneIcon,
  ShieldIcon,
  CalendarIcon,
  EditIcon,
  ImageIcon,
  Loader2Icon,
  SaveIcon,
  UploadCloudIcon,
  XIcon,
} from 'lucide-react'
import { getWebAuth } from '@/api/generated/web-auth/web-auth'
import { getWebFiles } from '@/api/generated/web-files/web-files'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import type { WebUserProfileUpdateDTO, WebUserVO } from '@/api/generated/model'

const webAuthApi = getWebAuth()
const webFilesApi = getWebFiles()

interface WorkspaceContext {
  user?: WebUserVO
  onUserChange: (user: WebUserVO) => void
}

interface ProfileFormState {
  nickname: string
  email: string
  phone: string
  avatar: string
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

function createFormState(user?: WebUserVO): ProfileFormState {
  return {
    nickname: user?.nickname ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
    avatar: user?.avatar ?? '',
  }
}

function isValidEmail(email: string) {
  if (!email) {
    return true
  }

  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export function ProfilePage() {
  const { user, onUserChange } = useOutletContext<WorkspaceContext>()
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)
  const [form, setForm] = useState<ProfileFormState>(() => createFormState(user))
  const [formError, setFormError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const avatarInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!isEditing) {
      setForm(createFormState(user))
    }
  }, [isEditing, user])

  const userInitial = user?.nickname?.charAt(0) ?? user?.username?.charAt(0) ?? 'U'
  const displayName = user?.nickname ?? user?.username ?? '用户'

  function updateFormField(field: keyof ProfileFormState, value: string) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }))
    setFormError(null)
    setSuccessMessage(null)
  }

  function startEditing() {
    setForm(createFormState(user))
    setIsEditing(true)
    setFormError(null)
    setSuccessMessage(null)
  }

  function cancelEditing() {
    setForm(createFormState(user))
    setIsEditing(false)
    setFormError(null)
  }

  async function handleAvatarUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file) {
      return
    }

    if (!file.type.startsWith('image/')) {
      setFormError('请选择图片文件作为头像')
      return
    }

    setIsUploadingAvatar(true)
    setFormError(null)
    setSuccessMessage(null)

    try {
      const response = await webFilesApi.uploadWebAvatar({ file })
      if (response.code !== 200 || !response.data?.url) {
        throw new Error(response.message || '头像上传失败，请稍后重试')
      }

      updateFormField('avatar', response.data.url)
      setSuccessMessage('头像已上传，保存资料后生效')
    } catch (error) {
      setFormError(error instanceof Error ? error.message : '头像上传失败，请稍后重试')
    } finally {
      setIsUploadingAvatar(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const payload: WebUserProfileUpdateDTO = {
      nickname: form.nickname.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      avatar: form.avatar.trim(),
    }

    if (!isValidEmail(payload.email ?? '')) {
      setFormError('请输入正确的邮箱地址')
      return
    }

    setIsSaving(true)
    setFormError(null)
    setSuccessMessage(null)

    try {
      const response = await webAuthApi.updateCurrentWebUser(payload)
      if (response.code !== 200) {
        throw new Error(response.message || '保存失败，请稍后重试')
      }

      const currentUserResponse = await webAuthApi.getCurrentWebUser()
      const nextUser =
        currentUserResponse.code === 200 && currentUserResponse.data
          ? currentUserResponse.data
          : {
              ...user,
              ...payload,
            }

      onUserChange(nextUser)
      setIsEditing(false)
      setSuccessMessage('资料已更新')
    } catch (error) {
      setFormError(error instanceof Error ? error.message : '保存失败，请稍后重试')
    } finally {
      setIsSaving(false)
    }
  }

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
              {!isEditing && (
                <Button
                  variant="outline"
                  size="sm"
                  className="shrink-0 gap-1.5"
                  onClick={startEditing}
                >
                  <EditIcon className="size-3.5" />
                  编辑资料
                </Button>
              )}
            </div>
          </div>

          {successMessage && !isEditing && (
            <div className="mx-8 mt-6 rounded-xl border border-ring/20 bg-ring/5 px-4 py-3 text-sm text-ring">
              {successMessage}
            </div>
          )}

          {isEditing ? (
            <form onSubmit={(event) => void handleSubmit(event)} className="px-8 py-6">
              <div className="mb-6">
                <h3 className="text-sm font-semibold text-foreground">编辑基本信息</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  修改后会同步更新当前登录会话中的用户资料
                </p>
              </div>

              <div className="flex flex-col gap-5">
                <label className="flex flex-col gap-2 text-sm font-medium text-foreground">
                  昵称
                  <Input
                    value={form.nickname}
                    maxLength={50}
                    placeholder="请输入昵称"
                    onChange={(event) => updateFormField('nickname', event.target.value)}
                  />
                </label>

                <label className="flex flex-col gap-2 text-sm font-medium text-foreground">
                  邮箱
                  <Input
                    type="email"
                    value={form.email}
                    maxLength={100}
                    placeholder="name@example.com"
                    aria-invalid={formError?.includes('邮箱') || undefined}
                    onChange={(event) => updateFormField('email', event.target.value)}
                  />
                </label>

                <label className="flex flex-col gap-2 text-sm font-medium text-foreground">
                  手机号
                  <Input
                    value={form.phone}
                    maxLength={20}
                    placeholder="请输入手机号"
                    onChange={(event) => updateFormField('phone', event.target.value)}
                  />
                </label>

                <label className="flex flex-col gap-2 text-sm font-medium text-foreground">
                  头像地址
                  <div className="flex flex-col gap-3 rounded-xl border border-border bg-background p-4 sm:flex-row sm:items-center">
                    <Avatar className="size-16 ring-2 ring-border">
                      <AvatarImage src={form.avatar} alt={displayName} />
                      <AvatarFallback className="bg-primary text-lg font-bold text-primary-foreground">
                        {userInitial}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <Input
                        value={form.avatar}
                        maxLength={255}
                        placeholder="https://example.com/avatar.png"
                        onChange={(event) => updateFormField('avatar', event.target.value)}
                      />
                      <p className="mt-2 text-xs font-normal text-muted-foreground">
                        支持 jpg/png/gif/webp，上传成功后点击保存资料才会正式生效
                      </p>
                    </div>
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/gif,image/webp"
                      className="hidden"
                      onChange={(event) => void handleAvatarUpload(event)}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      className="shrink-0 gap-1.5"
                      disabled={isUploadingAvatar || isSaving}
                      onClick={() => avatarInputRef.current?.click()}
                    >
                      {isUploadingAvatar ? (
                        <Loader2Icon className="size-4 animate-spin" />
                      ) : (
                        <UploadCloudIcon className="size-4" />
                      )}
                      {isUploadingAvatar ? '上传中...' : '上传头像'}
                    </Button>
                  </div>
                </label>
              </div>

              {formError && (
                <p className="mt-4 rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                  {formError}
                </p>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={cancelEditing}
                  disabled={isSaving}
                >
                  <XIcon className="size-4" />
                  取消
                </Button>
                <Button type="submit" disabled={isSaving}>
                  {isSaving ? (
                    <Loader2Icon className="size-4 animate-spin" />
                  ) : (
                    <SaveIcon className="size-4" />
                  )}
                  {isSaving ? '保存中...' : '保存修改'}
                </Button>
              </div>
            </form>
          ) : (
            <div className="px-8 py-2">
              <h3 className="mb-1 mt-4 text-sm font-semibold text-foreground">基本信息</h3>

              <InfoRow icon={UserIcon} label="用户名" value={user?.username} />
              <Separator />
              <InfoRow icon={UserIcon} label="昵称" value={user?.nickname} />
              <Separator />
              <InfoRow icon={MailIcon} label="邮箱" value={user?.email} />
              <Separator />
              <InfoRow icon={PhoneIcon} label="手机号" value={user?.phone} />
              <Separator />
              <InfoRow icon={ImageIcon} label="头像地址" value={user?.avatar} />
            </div>
          )}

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
