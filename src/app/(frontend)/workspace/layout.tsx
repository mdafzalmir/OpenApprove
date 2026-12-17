import { cookies } from 'next/headers'
import type { ReactNode } from 'react'

import { NewClientDialog } from '@/components/manage/new-client-dialog'
import { AppSidebar } from '@/components/shell/app-sidebar'
import { BottomNav } from '@/components/shell/bottom-nav'
import { PasswordPrompt } from '@/components/shell/password-prompt'
import { SessionKeepAlive } from '@/components/shell/session-keep-alive'
import { TopBar } from '@/components/shell/top-bar'
import { WorkspaceProvider } from '@/components/shell/workspace-provider'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { COOKIES } from '@/lib/constants/app'
import { getShell } from '@/server/controllers/workspace/workspace.queries'

/**
 * Workspace chrome. The sidebar state comes from a cookie so the server renders the
 * right width on first paint (no layout flash).
 */
export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const [shell, jar] = await Promise.all([getShell(), cookies()])
  const sidebarOpen = jar.get(COOKIES.sidebar)?.value !== 'false'

  return (
    <WorkspaceProvider shell={shell}>
      <SidebarProvider defaultOpen={sidebarOpen}>
        <AppSidebar />
        <SidebarInset className="min-w-0">
          <TopBar />
          <div className="mx-auto w-full max-w-300 px-4 pt-5 pb-28 nav:px-8 nav:pt-8 nav:pb-12">
            <PasswordPrompt />
            {children}
          </div>
        </SidebarInset>
        <BottomNav />
      </SidebarProvider>
      {shell.session.role === 'staff' ? <NewClientDialog /> : null}
      <SessionKeepAlive />
    </WorkspaceProvider>
  )
}
