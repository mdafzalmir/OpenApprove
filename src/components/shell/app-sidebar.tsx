'use client'

import { LogOut, PanelLeftClose, PanelLeft, Plus } from 'lucide-react'
import Link from 'next/link'

import { AgencyMark } from '@/components/common/agency-mark'
import { LinkPendingIcon } from '@/components/common/link-pending'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { stayIfSameUrl } from '@/lib/workspace/same-url'
import { logoutAction } from '@/server/controllers/auth/auth.actions'

import { NavBadge } from './nav-badge'
import { useWorkspace } from './workspace-provider'

/** Collapsed rail (76px): a centered 44px icon button, nothing else. */
const ICON_ONLY = cn(
  'group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:size-11! group-data-[collapsible=icon]:justify-center',
  'group-data-[collapsible=icon]:gap-0 group-data-[collapsible=icon]:p-0!',
)
/** Text and inline badges disappear on the collapsed rail; the tooltip shows the label. */
const EXPANDED_ONLY = 'group-data-[collapsible=icon]:hidden'

/**
 * Desktop (>= 900px) teal sidebar: 245px expanded, 76px icon rail when collapsed.
 * Staff items with a create action show a "+" on hover that opens the tab's create dialog.
 * Pending counts sit next to the label, or on the icon's corner when collapsed.
 */
export function AppSidebar() {
  const { shell, navItems, activeTab, badges, hrefFor, isStaff } = useWorkspace()
  const { state, toggleSidebar } = useSidebar()
  const collapsed = state === 'collapsed'

  return (
    <Sidebar collapsible="icon" className="border-r-0">
      <SidebarHeader className="px-4 pt-5 pb-4 group-data-[collapsible=icon]:px-4.5">
        <AgencyMark name={shell.settings.agencyName} inverted compact={collapsed} />
      </SidebarHeader>

      <SidebarContent className="px-2">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1.5">
              {navItems.map((item) => {
                const active = activeTab === item.key
                const count = item.badge ? badges[item.badge] : 0
                const create = isStaff ? item.create : undefined
                const href = hrefFor(item.key)
                return (
                  <SidebarMenuItem key={item.key}>
                    <SidebarMenuButton
                      asChild
                      isActive={active}
                      tooltip={count > 0 ? `${item.label} (${count})` : item.label}
                      size="lg"
                      className={cn(
                        'h-11 gap-3 overflow-visible rounded-xl px-3 text-[15px] text-sidebar-foreground/85 transition-colors',
                        'data-[active=true]:bg-mint data-[active=true]:text-white data-[active=true]:shadow-sm',
                        ICON_ONLY,
                        create && 'pr-9',
                      )}
                    >
                      <Link
                        href={href}
                        onClick={(e) => stayIfSameUrl(e, href)}
                        aria-current={active ? 'page' : undefined}
                      >
                        <span className="relative flex shrink-0">
                          <LinkPendingIcon icon={item.icon} className="size-5" />
                          <NavBadge
                            count={count}
                            className={cn(
                              'absolute -top-2 -right-2.5 hidden h-4 min-w-4 px-1 text-[10px] ring-2 group-data-[collapsible=icon]:inline-flex',
                              active ? 'bg-white text-teal ring-mint' : 'ring-sidebar',
                            )}
                          />
                        </span>
                        <span className={cn('flex-1 truncate', EXPANDED_ONLY)}>{item.label}</span>
                        <NavBadge
                          count={count}
                          className={cn(EXPANDED_ONLY, active && 'bg-white text-teal')}
                        />
                      </Link>
                    </SidebarMenuButton>
                    {create ? (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <SidebarMenuAction
                            asChild
                            showOnHover
                            className={cn(
                              'top-2.5! size-6 w-6 rounded-lg',
                              active
                                ? 'text-white hover:bg-white/15 hover:text-white'
                                : 'text-sidebar-foreground',
                            )}
                          >
                            <Link href={hrefFor(item.key, create.param)} aria-label={create.label}>
                              <LinkPendingIcon icon={Plus} />
                            </Link>
                          </SidebarMenuAction>
                        </TooltipTrigger>
                        <TooltipContent side="right">{create.label}</TooltipContent>
                      </Tooltip>
                    ) : null}
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="gap-1 px-2 pb-4">
        <SidebarMenu className="gap-1">
          <SidebarMenuItem>
            <form action={logoutAction}>
              <SidebarMenuButton
                type="submit"
                tooltip="Log out"
                className={cn('h-10 gap-3 rounded-xl px-3 text-sidebar-foreground/75', ICON_ONLY)}
              >
                <LogOut className="size-5" aria-hidden />
                <span className={cn('truncate', EXPANDED_ONLY)}>
                  Log out · {shell.session.name}
                </span>
              </SidebarMenuButton>
            </form>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={toggleSidebar}
              tooltip={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className={cn('h-10 gap-3 rounded-xl px-3 text-sidebar-foreground/60', ICON_ONLY)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <PanelLeft className="size-5" /> : <PanelLeftClose className="size-5" />}
              <span className={EXPANDED_ONLY}>Collapse</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
