import { handlePresign } from '@/server/controllers/files/files.routes'

/** Signed upload URL for a direct browser → R2 upload (thin route, logic in the controller). */
export function POST(request: Request): Promise<Response> {
  return handlePresign(request)
}
