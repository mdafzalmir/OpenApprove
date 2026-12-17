'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useTransition,
  type ReactNode,
} from 'react'

import { COOKIES } from '@/lib/constants/app'
import { ALL_CLIENTS, resolveSelectedClientId } from '@/lib/workspace/selection'
import type { BadgeCountsDTO, ClientOptionDTO, ShellDTO } from '@/server/dto'

import { CREATE_PARAM } from '@/hooks/use-create-param'

import { NAV_ITEMS, tabFromPath, type NavItem, type TabKey } from './nav-items'

interface WorkspaceContextValue {
  shell: ShellDTO
  isStaff: boolean
  navItems: NavItem[]
  activeTab: TabKey | null
  selectedClient: ClientOptionDTO | null
  badges: BadgeCountsDTO
  /** Link to a tab that keeps the current client selection; `createParam` also opens its create dialog. */
  hrefFor: (tab: TabKey, createParam?: string) => string
  /** Switches client (null = All clients), remembers it, and stays on the current tab. */
  selectClient: (clientId: number | null) => void
  switching: boolean
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null)

const ONE_YEAR = 60 * 60 * 24 * 365

function rememberClient(clientId: number | null) {
  document.cookie =
    clientId === null
      ? `${COOKIES.selectedClient}=; path=/; max-age=0; samesite=lax`
      : `${COOKIES.selectedClient}=${clientId}; path=/; max-age=${ONE_YEAR}; samesite=lax`
}

/** Shares shell data and the client selection with every piece of app chrome. */
export function WorkspaceProvider({ shell, children }: { shell: ShellDTO; children: ReactNode }) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const router = useRouter()
  const [switching, startTransition] = useTransition()

  const isStaff = shell.session.role === 'staff'
  const requested = searchParams.get('client')

  const selectedClient = useMemo(() => {
    if (!isStaff) return shell.clients[0] ?? null
    const id = resolveSelectedClientId(
      shell.clients.map((c) => c.id),
      requested,
      shell.rememberedClient,
    )
    return shell.clients.find((c) => c.id === id) ?? null
  }, [isStaff, shell.clients, shell.rememberedClient, requested])

  const hrefFor = useCallback(
    (tab: TabKey, createParam?: string) => {
      const params = new URLSearchParams()
      if (isStaff) params.set('client', selectedClient ? String(selectedClient.id) : ALL_CLIENTS)
      if (createParam) params.set(CREATE_PARAM, createParam)
      const qs = params.toString()
      return qs ? `/workspace/${tab}?${qs}` : `/workspace/${tab}`
    },
    [isStaff, selectedClient],
  )

  const selectClient = useCallback(
    (clientId: number | null) => {
      rememberClient(clientId)
      startTransition(() => {
        router.push(`${pathname}?client=${clientId ?? ALL_CLIENTS}`)
      })
    },
    [pathname, router],
  )

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      shell,
      isStaff,
      navItems: NAV_ITEMS[shell.session.role],
      activeTab: tabFromPath(pathname),
      selectedClient,
      badges: selectedClient
        ? (shell.badges.byClient[selectedClient.id] ?? { approvals: 0, requests: 0 })
        : shell.badges.all,
      hrefFor,
      selectClient,
      switching,
    }),
    [shell, isStaff, pathname, selectedClient, hrefFor, selectClient, switching],
  )

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext)
  if (!ctx) throw new Error('useWorkspace must be used inside <WorkspaceProvider>')
  return ctx
}
