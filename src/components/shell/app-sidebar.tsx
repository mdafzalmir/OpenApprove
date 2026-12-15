'use client'

import { LogOut, PanelLeftClose, PanelLeft, ShieldCheck } from 'lucide-react'
import Link from 'next/link'

import { AgencyMark } from '@/components/common/agency-mark'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar'
import { cn } from '@/lib/utils'
import { logoutAction } from '@/server/controllers/auth/auth.actions'

import { NavBadge } from './nav-badge'
import { useWorkspace } from './workspace-provider'

/** Desktop (>= 900px) teal sidebar: 245px expanded, 76px icon rail when collapsed. */
export function AppSidebar() {
  const { shell, navItems, activeTab, badges, hrefFor, isStaff } = useWorkspace()
  const { state, toggleSidebar } = useSidebar()
  const collapsed = state === 'collapsed'

  return (
    <Sidebar collapsible="icon" className="border-r-0">
      <SidebarHeader className="px-4 pt-5 pb-4 group-data-[collapsible=icon]:px-[18px]">
        <AgencyMark name={shell.settings.agencyName} inverted compact={collapsed} />
      </SidebarHeader>

      <SidebarContent className="px-2">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1.5">
              {navItems.map((item) => {
                const active = activeTab === item.key
                const count = item.badge ? badges[item.badge] : 0
                return (
                  <SidebarMenuItem key={item.key}>
                    <SidebarMenuButton
                      asChild
                      isActive={active}
                      tooltip={item.label}
                      size="lg"
                      className={cn(
                        'h-11 gap-3 rounded-xl px-3 text-[15px] text-sidebar-foreground/85 transition-colors',
                        'group-data-[collapsible=icon]:size-11! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0!',
                        'data-[active=true]:bg-mint data-[active=true]:text-white data-[active=true]:shadow-sm',
                      )}
                    >
                      <Link href={hrefFor(item.key)} aria-current={active ? 'page' : undefined}>
                        <span className="relative">
                          <item.icon className="size-5" aria-hidden />
                          {collapsed && count > 0 ? (
                            <span aria-hidden className="absolute -top-1 -right-1 size-2.5 rounded-full bg-white ring-2 ring-mint" />
                          ) : null}
                        </span>
                        <span className="flex-1 truncate">{item.label}</span>
                        <NavBadge count={count} className={cn(active && 'bg-white text-teal')} />
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="gap-1 px-2 pb-4">
        <SidebarMenu className="gap-1">
          {isStaff ? (
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="Admin panel" className="h-10 gap-3 rounded-xl px-3 text-sidebar-foreground/75">
                <Link href="/admin" prefetch={false}>
                  <ShieldCheck className="size-5" aria-hidden />
                  <span>Admin panel</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ) : null}
          <SidebarMenuItem>
            <form action={logoutAction}>
              <SidebarMenuButton type="submit" tooltip="Log out" className="h-10 gap-3 rounded-xl px-3 text-sidebar-foreground/75">
                <LogOut className="size-5" aria-hidden />
                <span className="truncate">Log out · {shell.session.name}</span>
              </SidebarMenuButton>
            </form>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={toggleSidebar}
              tooltip={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="h-10 gap-3 rounded-xl px-3 text-sidebar-foreground/60"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <PanelLeft className="size-5" /> : <PanelLeftClose className="size-5" />}
              <span>Collapse</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
