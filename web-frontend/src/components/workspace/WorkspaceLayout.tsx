import { useEffect, useState } from 'react'
import { Outlet, useNavigate, useOutletContext } from 'react-router-dom'
import { MenuIcon, PanelLeftIcon } from 'lucide-react'
import { getWebAuth } from '@/api/generated/web-auth/web-auth'
import { getWebCredit } from '@/api/generated/web-credit/web-credit'
import type { CreditBalanceVO, WebUserVO } from '@/api/generated/model'
import { clearAuthSession, getAuthSession, updateSessionUser } from '@/utils/auth-session'
import { SidebarProvider, SidebarInset, useSidebar } from '@/components/ui/sidebar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { WorkspaceSidebar } from './WorkspaceSidebar'
import logoSrc from '@/assets/logo.png'

interface WorkspaceLayoutContext {
  user?: WebUserVO
  onUserChange: (user: WebUserVO) => void
  credit?: CreditBalanceVO
  onCreditChange: (credit: CreditBalanceVO) => void
  refreshCreditBalance: () => void
}

export function useWorkspaceLayout() {
  return useOutletContext<WorkspaceLayoutContext>()
}

const webAuthApi = getWebAuth()
const webCreditApi = getWebCredit()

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
  const [credit, setCredit] = useState<CreditBalanceVO | undefined>()
  const [isCreditLoading, setIsCreditLoading] = useState(false)

  function handleUserChange(nextUser: WebUserVO) {
    setUser(nextUser)
    updateSessionUser(nextUser)
  }

  async function refreshCreditBalance() {
    setIsCreditLoading(true)
    try {
      const response = await webCreditApi.getCreditBalance()
      if (response.code === 200 && response.data) {
        setCredit(response.data)
      }
    } catch {
      // Ignore
    } finally {
      setIsCreditLoading(false)
    }
  }

  useEffect(() => {
    let active = true

    async function loadWorkspaceData() {
      try {
        const [userResponse, creditResponse] = await Promise.all([
          webAuthApi.getCurrentWebUser(),
          webCreditApi.getCreditBalance(),
        ])
        if (!active) return

        if (userResponse.code === 200 && userResponse.data) {
          setUser(userResponse.data)
          updateSessionUser(userResponse.data)
        }

        if (creditResponse.code === 200 && creditResponse.data) {
          setCredit(creditResponse.data)
        }
      } catch {
        if (!active) return
      }
    }

    void loadWorkspaceData()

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
          creditBalance={credit?.balance}
          isCreditLoading={isCreditLoading}
          onRefreshCredit={() => void refreshCreditBalance()}
        />
        <SidebarInset>
          <InsetHeader />
          <Outlet
            context={{
              user,
              onUserChange: handleUserChange,
              credit,
              onCreditChange: setCredit,
              refreshCreditBalance: () => void refreshCreditBalance(),
            }}
          />
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}
