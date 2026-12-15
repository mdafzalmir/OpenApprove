import 'server-only'

import config from '@payload-config'
import { getPayload, type Payload } from 'payload'

/**
 * Initialised Payload instance (cached by Payload across calls and hot reloads).
 * Only repositories and modules may call this (steering 03).
 */
export function getPayloadClient(): Promise<Payload> {
  return getPayload({ config })
}

export { config as payloadConfig }
