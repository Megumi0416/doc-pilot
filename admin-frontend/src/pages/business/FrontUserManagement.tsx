import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { useToast } from '@/hooks/use-toast'
import { TableSkeleton } from '@/components/skeletons'
import { getFrontUsers } from '@/api/generated/front-users/front-users'
import type { FrontUserDetailVO, FrontUserVO, ResetFrontUserPasswordDTO, UpdateFrontUserDTO, UpdateFrontUserStatusDTO } from '@/api/generated/model'
import { ArrowUpRight, Eye, KeyRound, Pencil, Plus, RefreshCw, Search, ShieldCheck, ShieldOff, Trash2 } from 'lucide-react'

const frontUsersApi = getFrontUsers()

interface FormData {
  username: string
  password: string
  nickname: string
  email: string
  phone: string
  avatar: string
  status: number
}

const initialFormData: FormData = {
  username: '',
  password: '',
  nickname: '',
  email: '',
  phone: '',
  avatar: '',
  status: 1,
}

export default function FrontUserManagement() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const [users, setUsers] = useState<FrontUserVO[]>([])
  const [loading, setLoading] = useState(false)
  const [total, setTotal] = useState(0)
  const [current, setCurrent] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [providerFilter, setProviderFilter] = useState('')

  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogTitle, setDialogTitle] = useState('创建前台用户')
  const [formData, setFormData] = useState<FormData>(initialFormData)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [formLoading, setFormLoading] = useState(false)

  const [detailOpen, setDetailOpen] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detail, setDetail] = useState<FrontUserDetailVO | null>(null)

  const [passwordOpen, setPasswordOpen] = useState(false)
  const [passwordUser, setPasswordUser] = useState<FrontUserVO | null>(null)
  const [newPassword, setNewPassword] = useState('')
  const [passwordLoading, setPasswordLoading] = useState(false)

  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deletingUser, setDeletingUser] = useState<FrontUserVO | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const res = await frontUsersApi.listFrontUsers({
        pageNum: current,
        pageSize,
        keyword: searchKeyword || undefined,
        status: statusFilter === 'all' ? undefined : Number(statusFilter),
        provider: providerFilter || undefined,
      })
      if (res.code === 200 && res.data) {
        setUsers(res.data.records || [])
        setTotal(res.data.total || 0)
        setCurrent(res.data.current || 1)
        setPageSize(res.data.size || 10)
      } else {
        toast({ title: '获取前台用户列表失败', description: res.message, variant: 'destructive' })
      }
    } catch {
      toast({ title: '获取前台用户列表失败', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }, [current, pageSize, providerFilter, searchKeyword, statusFilter, toast])

  useEffect(() => { fetchUsers() }, [fetchUsers])

  const openCreateDialog = () => {
    setDialogTitle('创建前台用户')
    setFormData(initialFormData)
    setEditingId(null)
    setDialogOpen(true)
  }

  const openEditDialog = async (id: number) => {
    setDialogTitle('编辑前台用户')
    setEditingId(id)
    setDialogOpen(true)
    setFormLoading(true)
    try {
      const res = await frontUsersApi.getFrontUserDetail({ id })
      if (res.code === 200 && res.data) {
        setFormData({
          username: res.data.username || '',
          password: '',
          nickname: res.data.nickname || '',
          email: res.data.email || '',
          phone: res.data.phone || '',
          avatar: res.data.avatar || '',
          status: res.data.status ?? 1,
        })
      } else {
        toast({ title: '获取前台用户详情失败', description: res.message, variant: 'destructive' })
        setDialogOpen(false)
      }
    } catch {
      toast({ title: '获取前台用户详情失败', variant: 'destructive' })
      setDialogOpen(false)
    } finally {
      setFormLoading(false)
    }
  }

  const openDetailDialog = async (id: number) => {
    setDetailOpen(true)
    setDetail(null)
    setDetailLoading(true)
    try {
      const res = await frontUsersApi.getFrontUserDetail({ id })
      if (res.code === 200 && res.data) {
        setDetail(res.data)
      } else {
        toast({ title: '获取前台用户详情失败', description: res.message, variant: 'destructive' })
      }
    } catch {
      toast({ title: '获取前台用户详情失败', variant: 'destructive' })
    } finally {
      setDetailLoading(false)
    }
  }

  const handleSubmit = async () => {
    if (!editingId && !formData.username) {
      toast({ title: '请填写用户名', variant: 'destructive' })
      return
    }
    if (!editingId && !formData.password) {
      toast({ title: '请填写密码', variant: 'destructive' })
      return
    }

    setFormLoading(true)
    try {
      const updateData: UpdateFrontUserDTO | CreateFrontUserDTOLike = editingId
        ? {
          id: editingId,
          nickname: formData.nickname || undefined,
          email: formData.email || undefined,
          phone: formData.phone || undefined,
          avatar: formData.avatar || undefined,
        }
        : {
          username: formData.username,
          password: formData.password,
          nickname: formData.nickname || undefined,
          email: formData.email || undefined,
          phone: formData.phone || undefined,
          avatar: formData.avatar || undefined,
          status: formData.status,
        }
      const res = editingId
        ? await frontUsersApi.updateFrontUser(updateData as UpdateFrontUserDTO)
        : await frontUsersApi.createFrontUser(updateData as CreateFrontUserDTOLike)

      if (res.code === 200) {
        toast({ title: editingId ? '更新前台用户成功' : '创建前台用户成功' })
        setDialogOpen(false)
        fetchUsers()
      } else {
        toast({ title: '保存失败', description: res.message, variant: 'destructive' })
      }
    } catch {
      toast({ title: '保存失败', variant: 'destructive' })
    } finally {
      setFormLoading(false)
    }
  }

  const handleToggleStatus = async (user: FrontUserVO) => {
    if (!user.id) return
    const nextStatus = user.status === 1 ? 0 : 1
    try {
      const statusData: UpdateFrontUserStatusDTO = { id: user.id, status: nextStatus }
      const res = await frontUsersApi.updateFrontUserStatus(statusData)
      if (res.code === 200) {
        toast({ title: nextStatus === 1 ? '已启用前台用户' : '已禁用前台用户' })
        fetchUsers()
      } else {
        toast({ title: '状态更新失败', description: res.message, variant: 'destructive' })
      }
    } catch {
      toast({ title: '状态更新失败', variant: 'destructive' })
    }
  }

  const handleResetPassword = async () => {
    if (!passwordUser?.id || !newPassword) {
      toast({ title: '请填写新密码', variant: 'destructive' })
      return
    }
    setPasswordLoading(true)
    try {
      const resetData: ResetFrontUserPasswordDTO = { id: passwordUser.id, password: newPassword }
      const res = await frontUsersApi.resetFrontUserPassword(resetData)
      if (res.code === 200) {
        toast({ title: '密码重置成功' })
        setPasswordOpen(false)
      } else {
        toast({ title: '密码重置失败', description: res.message, variant: 'destructive' })
      }
    } catch {
      toast({ title: '密码重置失败', variant: 'destructive' })
    } finally {
      setPasswordLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!deletingUser?.id) return
    setDeleteLoading(true)
    try {
      const res = await frontUsersApi.deleteFrontUser({ id: deletingUser.id })
      if (res.code === 200) {
        toast({ title: '删除前台用户成功' })
        setDeleteOpen(false)
        fetchUsers()
      } else {
        toast({ title: '删除失败', description: res.message, variant: 'destructive' })
      }
    } catch {
      toast({ title: '删除失败', variant: 'destructive' })
    } finally {
      setDeleteLoading(false)
    }
  }

  const openPasswordDialog = (user: FrontUserVO) => {
    setPasswordUser(user)
    setNewPassword('')
    setPasswordOpen(true)
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">前台用户</h1>
          <p className="text-muted-foreground mt-1">管理面向外部用户的账号，并查看第三方账号绑定</p>
        </div>
        <Button onClick={openCreateDialog}><Plus className="w-4 h-4 mr-2" />创建前台用户</Button>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
            <div>
              <CardTitle className="text-lg">用户列表</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">紧凑布局下会自动收起头像、最后登录等低优先级字段，宽屏时恢复完整信息。</p>
            </div>
            <div className="grid min-w-0 gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,16rem)_11rem_8rem_auto]">
              <div className="relative min-w-0">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="搜索用户名/昵称/邮箱/手机号"
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && fetchUsers()}
                  className="pl-9 h-9"
                />
              </div>
              <Input
                placeholder="绑定来源，如 github"
                value={providerFilter}
                onChange={(e) => { setProviderFilter(e.target.value); setCurrent(1) }}
                className="h-9 w-full"
              />
              <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setCurrent(1) }}>
                <SelectTrigger className="h-9 w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部状态</SelectItem>
                  <SelectItem value="1">正常</SelectItem>
                  <SelectItem value="0">禁用</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm" onClick={fetchUsers} disabled={loading} className="w-full xl:w-auto">
                <RefreshCw className={`w-4 h-4 mr-1.5 ${loading ? 'animate-spin' : ''}`} />刷新
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="mx-4 mb-4 overflow-hidden rounded-lg border">
            <Table className="table-fixed">
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="hidden w-14 text-center h-10 2xl:table-cell">ID</TableHead>
                  <TableHead className="hidden w-16 text-center 2xl:table-cell">头像</TableHead>
                  <TableHead className="w-[9rem] text-center 2xl:hidden">用户</TableHead>
                  <TableHead className="hidden w-[7.5rem] text-center 2xl:table-cell">用户名</TableHead>
                  <TableHead className="hidden w-[7rem] text-center 2xl:table-cell">昵称</TableHead>
                  <TableHead className="w-[9rem] text-center 2xl:hidden">联系方式</TableHead>
                  <TableHead className="hidden w-[8.5rem] text-center 2xl:table-cell">邮箱</TableHead>
                  <TableHead className="hidden w-[8.5rem] text-center 2xl:table-cell">手机号</TableHead>
                  <TableHead className="w-[6.5rem] text-center 2xl:w-[8rem]">第三方绑定</TableHead>
                  <TableHead className="w-24 text-center">积分余额</TableHead>
                  <TableHead className="w-20 text-center">状态</TableHead>
                  <TableHead className="w-[11rem] text-center 2xl:w-[11.5rem]">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={11} className="p-0"><TableSkeleton rows={5} cols={11} /></TableCell></TableRow>
                ) : users.length === 0 ? (
                  <TableRow><TableCell colSpan={11} className="text-center py-12 text-muted-foreground">暂无数据</TableCell></TableRow>
                ) : users.map((user, i) => (
                  <TableRow key={user.id} className={i % 2 === 0 ? 'bg-background' : 'bg-muted/20'}>
                    <TableCell className="hidden py-3 text-center font-mono text-sm 2xl:table-cell">{user.id}</TableCell>
                    <TableCell className="hidden py-3 2xl:table-cell">
                      <div className="flex justify-center">
                        <UserAvatar user={user} />
                      </div>
                    </TableCell>
                    <TableCell className="py-3 2xl:hidden">
                      <div className="space-y-0.5 text-center">
                        <div className="truncate font-medium" title={user.username || '-'}>
                          {user.username || '-'}
                        </div>
                        <div className="truncate text-xs text-muted-foreground" title={user.nickname || '-'}>
                          {user.nickname || '-'}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden py-3 text-center font-medium 2xl:table-cell">
                      <div className="mx-auto truncate" title={user.username || '-'}>
                        {user.username || '-'}
                      </div>
                    </TableCell>
                    <TableCell className="hidden py-3 text-center 2xl:table-cell">
                      <div className="mx-auto truncate" title={user.nickname || '-'}>
                        {user.nickname || '-'}
                      </div>
                    </TableCell>
                    <TableCell className="py-3 2xl:hidden">
                      <div className="space-y-0.5 text-center">
                        <div className="truncate" title={user.email || user.phone || '-'}>
                          {user.email || user.phone || '-'}
                        </div>
                        {user.email && user.phone ? (
                          <div className="truncate text-xs text-muted-foreground" title={user.phone}>
                            {user.phone}
                          </div>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className="hidden py-3 text-center 2xl:table-cell">
                      <div className="mx-auto truncate" title={user.email || '-'}>
                        {user.email || '-'}
                      </div>
                    </TableCell>
                    <TableCell className="hidden py-3 text-center 2xl:table-cell">
                      <div className="mx-auto truncate" title={user.phone || '-'}>
                        {user.phone || '-'}
                      </div>
                    </TableCell>
                    <TableCell className="text-center py-3">
                      <div className="mx-auto flex max-w-[8rem] flex-wrap justify-center gap-1 2xl:max-w-[9rem]">
                        {(user.oauthProviders || []).length > 0 ? user.oauthProviders?.map((provider) => (
                          <Badge key={provider} variant="secondary" className="text-xs">{provider}</Badge>
                        )) : <span className="text-muted-foreground">未绑定</span>}
                      </div>
                    </TableCell>
                    <TableCell className="text-center py-3">
                      <button
                        type="button"
                        className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                        onClick={() => user.id && navigate(`/business/credit-transactions?userId=${user.id}`)}
                      >
                        <span>{user.creditBalance ?? 0}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
                      </button>
                    </TableCell>
                    <TableCell className="text-center py-3">
                      {user.status === 1 ? <Badge className="bg-emerald-500 text-xs">正常</Badge> : <Badge variant="destructive" className="text-xs">禁用</Badge>}
                    </TableCell>
                    <TableCell className="text-center py-3">
                      <div className="mx-auto grid w-fit grid-cols-6 place-items-center gap-0.5 2xl:flex 2xl:justify-center 2xl:gap-1">
                        <Button variant="ghost" size="icon" className="col-span-2 h-7 w-7 2xl:h-8 2xl:w-8" title="详情" onClick={() => user.id && openDetailDialog(user.id)}><Eye className="h-3 w-3 2xl:h-3.5 2xl:w-3.5" /></Button>
                        <Button variant="ghost" size="icon" className="col-span-2 h-7 w-7 2xl:h-8 2xl:w-8" title="编辑" onClick={() => user.id && openEditDialog(user.id)}><Pencil className="h-3 w-3 2xl:h-3.5 2xl:w-3.5" /></Button>
                        <Button variant="ghost" size="icon" className="col-span-2 h-7 w-7 2xl:h-8 2xl:w-8" title="重置密码" onClick={() => openPasswordDialog(user)}><KeyRound className="h-3 w-3 2xl:h-3.5 2xl:w-3.5" /></Button>
                        <Button variant="ghost" size="icon" className="col-span-2 col-start-2 h-7 w-7 2xl:h-8 2xl:w-8" title={user.status === 1 ? '禁用' : '启用'} onClick={() => handleToggleStatus(user)}>
                          {user.status === 1 ? <ShieldOff className="h-3 w-3 2xl:h-3.5 2xl:w-3.5" /> : <ShieldCheck className="h-3 w-3 2xl:h-3.5 2xl:w-3.5" />}
                        </Button>
                        <Button variant="ghost" size="icon" className="col-span-2 h-7 w-7 2xl:h-8 2xl:w-8" title="删除" onClick={() => { setDeletingUser(user); setDeleteOpen(true) }}><Trash2 className="h-3 w-3 text-destructive 2xl:h-3.5 2xl:w-3.5" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {total > 0 && (
            <div className="flex flex-col gap-3 px-4 pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm text-muted-foreground">共 {total} 条，第 {current}/{totalPages} 页</div>
              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                <Select value={String(pageSize)} onValueChange={(v) => { setPageSize(Number(v)); setCurrent(1) }}>
                  <SelectTrigger className="w-28 h-8"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10条/页</SelectItem>
                    <SelectItem value="20">20条/页</SelectItem>
                    <SelectItem value="50">50条/页</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="outline" size="sm" className="h-8 w-16" onClick={() => setCurrent(c => c - 1)} disabled={current <= 1}>上一页</Button>
                <span className="text-sm px-2">{current} / {totalPages}</span>
                <Button variant="outline" size="sm" className="h-8 w-16" onClick={() => setCurrent(c => c + 1)} disabled={current >= totalPages}>下一页</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{dialogTitle}</DialogTitle>
            <DialogDescription>{editingId ? '修改前台用户资料' : '填写信息创建新的前台账号'}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="username">用户名 {!editingId && <span className="text-destructive">*</span>}</Label>
              <Input id="username" value={formData.username} onChange={(e) => setFormData({ ...formData, username: e.target.value })} disabled={!!editingId} placeholder="请输入用户名" />
            </div>
            {!editingId && (
              <div className="grid gap-2">
                <Label htmlFor="password">密码 <span className="text-destructive">*</span></Label>
                <Input id="password" type="password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} placeholder="请输入密码" />
              </div>
            )}
            <div className="grid gap-2"><Label htmlFor="nickname">昵称</Label><Input id="nickname" value={formData.nickname} onChange={(e) => setFormData({ ...formData, nickname: e.target.value })} placeholder="请输入昵称" /></div>
            <div className="grid gap-2"><Label htmlFor="email">邮箱</Label><Input id="email" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} placeholder="请输入邮箱" /></div>
            <div className="grid gap-2"><Label htmlFor="phone">手机号</Label><Input id="phone" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} placeholder="请输入手机号" /></div>
            <div className="grid gap-2"><Label htmlFor="avatar">头像URL</Label><Input id="avatar" value={formData.avatar} onChange={(e) => setFormData({ ...formData, avatar: e.target.value })} placeholder="请输入头像URL" /></div>
            {!editingId && (
              <div className="flex items-center gap-2">
                <Label htmlFor="status">启用状态</Label>
                <Switch id="status" checked={formData.status === 1} onCheckedChange={(checked) => setFormData({ ...formData, status: checked ? 1 : 0 })} />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>取消</Button>
            <Button onClick={handleSubmit} disabled={formLoading}>{formLoading ? '提交中...' : editingId ? '保存' : '创建'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>前台用户详情</DialogTitle>
            <DialogDescription>查看账号资料和第三方账号绑定</DialogDescription>
          </DialogHeader>
          {detailLoading ? (
            <div className="py-8 text-center text-muted-foreground">加载中...</div>
          ) : detail ? (
            <div className="space-y-5 py-2">
              <div className="flex items-center gap-3 rounded-lg border bg-muted/20 p-3">
                <UserAvatar user={detail} className="size-12" />
                <div>
                  <div className="font-medium">{detail.nickname || detail.username || '-'}</div>
                  <div className="text-sm text-muted-foreground">{detail.username || '-'}</div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <InfoItem label="用户名" value={detail.username} />
                <InfoItem label="昵称" value={detail.nickname} />
                <InfoItem label="邮箱" value={detail.email} />
                <InfoItem label="手机号" value={detail.phone} />
                <InfoItem label="状态" value={detail.status === 1 ? '正常' : '禁用'} />
                <InfoItem label="最后登录" value={formatTime(detail.lastLoginTime)} />
              </div>
              <div>
                <h3 className="font-medium mb-3">第三方绑定</h3>
                {(detail.oauthBindings || []).length > 0 ? (
                  <div className="space-y-2">
                    {detail.oauthBindings?.map((binding) => (
                      <div key={binding.id} className="rounded-lg border p-3 text-sm">
                        <div className="flex items-center justify-between">
                          <Badge variant="secondary">{binding.provider}</Badge>
                          <span className="text-xs text-muted-foreground">绑定时间：{formatTime(binding.createTime)}</span>
                        </div>
                        <div className="mt-2 grid grid-cols-2 gap-2 text-muted-foreground">
                          <span>第三方UID：{binding.providerUid || '-'}</span>
                          <span>邮箱：{binding.email || '-'}</span>
                          <span>昵称：{binding.nickname || '-'}</span>
                          <span>更新时间：{formatTime(binding.updateTime)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed py-8 text-center text-muted-foreground">暂无第三方绑定</div>
                )}
              </div>
            </div>
          ) : (
            <div className="py-8 text-center text-muted-foreground">暂无详情</div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={passwordOpen} onOpenChange={setPasswordOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>重置密码 - {passwordUser?.username}</DialogTitle>
            <DialogDescription>为该前台用户设置新的登录密码</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2 py-4">
            <Label htmlFor="new-password">新密码</Label>
            <Input id="new-password" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="请输入新密码" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPasswordOpen(false)}>取消</Button>
            <Button onClick={handleResetPassword} disabled={passwordLoading}>{passwordLoading ? '提交中...' : '确认重置'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认删除</DialogTitle>
            <DialogDescription>确定要删除前台用户「{deletingUser?.username}」吗？其第三方绑定也会一并删除。</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>取消</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleteLoading}>{deleteLoading ? '删除中...' : '确认删除'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

type CreateFrontUserDTOLike = {
  username: string
  password: string
  nickname?: string
  email?: string
  phone?: string
  avatar?: string
  status: number
}

function UserAvatar({ user, className = 'size-8' }: { user: FrontUserVO; className?: string }) {
  const displayName = user.nickname || user.username || 'U'
  return (
    <Avatar className={className}>
      <AvatarImage src={user.avatar || ''} alt={displayName} />
      <AvatarFallback className="text-xs">{displayName.slice(0, 2).toUpperCase()}</AvatarFallback>
    </Avatar>
  )
}

function InfoItem({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div className="rounded-lg bg-muted/40 p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 font-medium">{value || '-'}</div>
    </div>
  )
}

function formatTime(value?: string | null) {
  if (!value) return '-'
  return value.replace('T', ' ').slice(0, 19)
}
