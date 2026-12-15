import { ActivityUpdates } from './ActivityUpdates'
import { AssetRequests } from './AssetRequests'
import { Clients } from './Clients'
import { Documents } from './Documents'
import { Media } from './Media'
import { MonthlyMetrics } from './MonthlyMetrics'
import { Packages } from './Packages'
import { PostComments } from './PostComments'
import { Posts } from './Posts'
import { Tasks } from './Tasks'
import { Users } from './Users'

/** Order here is the order in the admin sidebar within each group. */
export const collections = [
  Clients,
  Packages,
  MonthlyMetrics,
  Posts,
  PostComments,
  AssetRequests,
  Tasks,
  Media,
  Documents,
  Users,
  ActivityUpdates,
]
