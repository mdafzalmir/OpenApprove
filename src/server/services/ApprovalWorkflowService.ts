import type { PostStatus } from '@/lib/constants/content'
import type { CommentDTO, PostDTO } from '@/server/dto'
import { ConflictError } from '@/server/errors'
import type { Actor } from '@/server/modules/context'
import type { PostCommentRepository } from '@/server/repositories/PostCommentRepository'
import type { PostRepository } from '@/server/repositories/PostRepository'

export interface ApprovalItemDTO {
  post: PostDTO
  /** Earlier feedback on this post, oldest first. */
  comments: CommentDTO[]
}

export interface ApprovalPorts {
  posts: Pick<PostRepository, 'list' | 'get' | 'setStatus'>
  comments: Pick<PostCommentRepository, 'create' | 'listForPosts'>
}

/** The only status a decision can start from. */
const AWAITING: PostStatus = 'In review'

const ALREADY_ANSWERED = 'This was already answered. Refresh the page to see the latest.'

/**
 * Client approvals (steering 03, rule 6). The only transitions allowed are
 * `In review → Approved` and `In review → Revision requested`. Tenant scope comes from the
 * repositories: a client user can only reach their own posts.
 */
export class ApprovalWorkflowService {
  constructor(
    private readonly ports: ApprovalPorts,
    private readonly actor: Actor,
  ) {}

  /**
   * Posts waiting for a decision, soonest date first, with their feedback threads.
   * @param clientId staff only; client users always get their own client
   */
  async pending(clientId: number | null): Promise<ApprovalItemDTO[]> {
    const page = await this.ports.posts.list({
      clientId: this.actor.role === 'client' ? this.actor.clientId : clientId,
      statuses: [AWAITING],
    })
    const comments = await this.ports.comments.listForPosts(page.items.map((p) => p.id))
    return page.items.map((post) => ({
      post,
      comments: comments.filter((c) => c.postId === post.id),
    }))
  }

  /**
   * @throws NotFoundError for posts outside the caller's tenant
   * @throws ConflictError when the post is no longer waiting for approval
   */
  async approve(postId: number): Promise<void> {
    await this.assertAwaiting(postId)
    await this.ports.posts.setStatus(postId, 'Approved')
  }

  /**
   * Saves the feedback as a comment, then sends the post back to the team.
   * @throws NotFoundError for posts outside the caller's tenant
   * @throws ConflictError when the post is no longer waiting for approval
   */
  async requestChanges(postId: number, feedback: string): Promise<void> {
    await this.assertAwaiting(postId)
    await this.ports.comments.create(postId, feedback)
    await this.ports.posts.setStatus(postId, 'Revision requested')
  }

  private async assertAwaiting(postId: number): Promise<void> {
    const post = await this.ports.posts.get(postId)
    if (post.status !== AWAITING) throw new ConflictError(ALREADY_ANSWERED)
  }
}
