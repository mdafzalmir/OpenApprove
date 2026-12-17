import { describe, expect, it, vi } from 'vitest'

import type { PostDTO } from '@/server/dto'
import { ConflictError } from '@/server/errors'

import { ApprovalWorkflowService, type ApprovalPorts } from './ApprovalWorkflowService'

const client = { userId: 9, role: 'client' as const, clientId: 42 }

function post(status: PostDTO['status']): PostDTO {
  return {
    id: 1,
    clientId: 42,
    title: 'Reel',
    date: '2026-12-18',
    type: 'Reel',
    platforms: ['instagram'],
    status,
    caption: null,
    instructions: null,
    media: [],
    links: [],
  }
}

function fakePorts(status: PostDTO['status']): ApprovalPorts {
  return {
    posts: {
      list: vi.fn().mockResolvedValue({ items: [post(status)], total: 1, page: 1, pageCount: 1 }),
      get: vi.fn().mockResolvedValue(post(status)),
      setStatus: vi.fn().mockResolvedValue(undefined),
    },
    comments: {
      create: vi.fn().mockResolvedValue({}),
      listForPosts: vi.fn().mockResolvedValue([
        { id: 5, postId: 1 },
        { id: 6, postId: 2 },
      ]),
    },
  } as unknown as ApprovalPorts
}

describe('ApprovalWorkflowService', () => {
  it('lists only In review posts of the client, with their own comments', async () => {
    const ports = fakePorts('In review')
    const items = await new ApprovalWorkflowService(ports, client).pending(999)
    expect(ports.posts.list).toHaveBeenCalledWith({ clientId: 42, statuses: ['In review'] })
    expect(items[0]?.comments.map((c) => c.id)).toEqual([5])
  })

  it('approves a post that is in review', async () => {
    const ports = fakePorts('In review')
    await new ApprovalWorkflowService(ports, client).approve(1)
    expect(ports.posts.setStatus).toHaveBeenCalledWith(1, 'Approved')
  })

  it('saves feedback, then asks for changes', async () => {
    const ports = fakePorts('In review')
    await new ApprovalWorkflowService(ports, client).requestChanges(1, 'Brighter please')
    expect(ports.comments.create).toHaveBeenCalledWith(1, 'Brighter please')
    expect(ports.posts.setStatus).toHaveBeenCalledWith(1, 'Revision requested')
  })

  it.each(['Draft', 'Approved', 'Published'] as const)(
    'refuses to change a post that is %s',
    async (status) => {
      const ports = fakePorts(status)
      await expect(new ApprovalWorkflowService(ports, client).approve(1)).rejects.toBeInstanceOf(
        ConflictError,
      )
      expect(ports.posts.setStatus).not.toHaveBeenCalled()
    },
  )
})
