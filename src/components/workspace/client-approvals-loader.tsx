import 'server-only'

import { getClientApprovals } from '@/server/controllers/approvals/approvals.queries'

import { ClientApprovals } from './client-approvals'

/** Server loader for the client Approvals tab. */
export async function ClientApprovalsLoader() {
  return <ClientApprovals items={await getClientApprovals()} />
}
