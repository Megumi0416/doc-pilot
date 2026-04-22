import { UploadZone } from '@/components/workspace/UploadZone'
import { ExampleCards } from '@/components/workspace/ExampleCards'

export function WorkspaceHomePage() {
  return (
    <div className="flex flex-1 flex-col overflow-auto">
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-12 px-6 pb-12 pt-16 sm:px-10 lg:px-12">
        <UploadZone />
        <ExampleCards />
      </div>
    </div>
  )
}
