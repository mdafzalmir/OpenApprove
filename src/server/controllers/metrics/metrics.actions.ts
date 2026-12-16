'use server'

import type { ActionResult } from '@/server/action-result'

import { formObject, zId } from '../shared/fields'
import { staffMutation } from '../shared/staff'
import { metricsSchema, updateMetricsSchema } from './metrics.schemas'

/** Numbers typed by staff are always marked as manual. */
export async function createMetricsAction(formData: FormData): Promise<ActionResult<null>> {
  return staffMutation(async (c) => {
    await c.metrics.create({ ...metricsSchema.parse(formObject(formData)), source: 'manual' })
    return null
  })
}

export async function updateMetricsAction(formData: FormData): Promise<ActionResult<null>> {
  return staffMutation(async (c) => {
    const { id, ...input } = updateMetricsSchema.parse(formObject(formData))
    await c.metrics.update(id, { ...input, source: 'manual' })
    return null
  })
}

export async function deleteMetricsAction(id: number): Promise<ActionResult<null>> {
  return staffMutation(async (c) => {
    await c.metrics.remove(zId.parse(id))
    return null
  })
}
