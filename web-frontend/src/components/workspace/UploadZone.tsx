import { useState, useRef, useCallback } from 'react'
import {
  SettingsIcon,
  UploadIcon,
  GlobeIcon,
  FileTextIcon,
  XIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'

export function UploadZone() {
  const [isDragging, setIsDragging] = useState(false)
  const [showNotice, setShowNotice] = useState(true)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  return (
    <div className="w-full">
      <div className="mb-10">
        <h1 className="font-display text-4xl font-bold text-foreground">智能解析</h1>
        <p className="mt-3 text-lg text-muted-foreground">上传您的文档，向 agent 提问任何要求</p>
      </div>

      <div
        className={`relative rounded-2xl border-2 border-dashed p-10 transition-colors ${
          isDragging
            ? 'border-ring bg-accent/50'
            : 'border-border bg-card'
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <button
          className="absolute right-5 top-5 flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <SettingsIcon className="size-4" />
          <span>设置</span>
        </button>

        <div className="flex flex-col items-center py-8">
          <div className="mb-8 flex items-center justify-center">
            <div className="flex size-14 items-center justify-center rounded-xl bg-amber-50 text-amber-600 shadow-sm ring-1 ring-amber-200/50">
              <FileTextIcon className="size-7" />
            </div>
            <div className="-ml-2 flex size-14 items-center justify-center rounded-xl bg-red-50 text-red-500 shadow-sm ring-1 ring-red-200/50">
              <svg viewBox="0 0 24 24" className="size-7" fill="currentColor">
                <path d="M7 18h10V6H7v12zm1-11h8v10H8V7z" />
                <path d="M9 8h6v2H9V8zm0 3h6v1H9v-1zm0 2h4v1H9v-1z" />
              </svg>
            </div>
            <div className="-ml-2 flex size-14 items-center justify-center rounded-xl bg-teal-50 text-teal-600 shadow-sm ring-1 ring-teal-200/50">
              <svg viewBox="0 0 24 24" className="size-7" fill="currentColor">
                <path d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
              </svg>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="lg"
              className="gap-2 px-5"
              onClick={() => fileInputRef.current?.click()}
            >
              <UploadIcon className="size-4" />
              上传文件
            </Button>
            <Button variant="outline" size="lg" className="gap-2 px-5">
              <GlobeIcon className="size-4" />
              网页链接
            </Button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            multiple
            accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.md,.html"
          />
        </div>

        {showNotice && (
          <div className="mt-2 flex items-center justify-between rounded-lg bg-accent/60 px-4 py-2.5">
            <p className="text-sm text-ring">
              服务策略调整：单日上限 5000 份 | 单文件 ≤200 页 | 高优每日 1000 页 | 频控优化
            </p>
            <button
              onClick={() => setShowNotice(false)}
              className="ml-3 flex shrink-0 items-center justify-center rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground"
            >
              <XIcon className="size-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
