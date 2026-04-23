import { useEffect, useState } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { MenuIcon, PanelLeftIcon } from 'lucide-react'
import { getWebAuth } from '@/api/generated/web-auth/web-auth'
import type { WebUserVO } from '@/api/generated/model'
import { clearAuthSession, getAuthSession, updateSessionUser } from '@/utils/auth-session'
import { SidebarProvider, SidebarInset, useSidebar } from '@/components/ui/sidebar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { WorkspaceSidebar } from './WorkspaceSidebar'
import logoSrc from '@/assets/logo.png'

const webAuthApi = getWebAuth()

function InsetHeader() {
  const { toggleSidebar, isMobile, state } = useSidebar()

  const showToggle = isMobile || state === 'collapsed'

  return (
    <div className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-4">
      {showToggle && (
        <button
          onClick={toggleSidebar}
          className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          {isMobile ? <MenuIcon className="size-5" /> : <PanelLeftIcon className="size-5" />}
        </button>
      )}
      {showToggle && (
        <div className="flex items-center gap-2">
          <img src={logoSrc} alt="Doc Pilot" className="h-6 w-auto" />
          <span className="text-sm font-semibold text-foreground">Doc Pilot</span>
        </div>
      )}
    </div>
  )
}

export function WorkspaceLayout() {
  const navigate = useNavigate()
  const session = getAuthSession()
  const [user, setUser] = useState<WebUserVO | undefined>(session?.user)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  function handleUserChange(nextUser: WebUserVO) {
    setUser(nextUser)
    updateSessionUser(nextUser)
  }

  useEffect(() => {
    let active = true

    async function loadCurrentUser() {
      try {
        const response = await webAuthApi.getCurrentWebUser()
        if (!active) return

        if (response.code === 200 && response.data) {
          setUser(response.data)
          updateSessionUser(response.data)
        }
      } catch {
        if (!active) return
      }
    }

    void loadCurrentUser()

    return () => {
      active = false
    }
  }, [])

  async function handleLogout() {
    setIsLoggingOut(true)
    try {
      await webAuthApi.logoutWebUser()
    } catch {
      // Ignore
    } finally {
      clearAuthSession()
      navigate('/auth', { replace: true })
      setIsLoggingOut(false)
    }
  }

  return (
    <TooltipProvider>
      <SidebarProvider>
        <WorkspaceSidebar
          user={user}
          onLogout={() => void handleLogout()}
          isLoggingOut={isLoggingOut}
        />
        <SidebarInset>
          <InsetHeader />
          <Outlet context={{ user, onUserChange: handleUserChange }} />
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}
