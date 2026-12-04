import './setup'

import { initializeDatabaseConnection, sequelizeKone, sequelizeUser } from '@/database/connection'
import logger from '@/util/logger'

// Test files run in parallel and would otherwise race to apply the same pending migrations
export default async () => {
  await initializeDatabaseConnection()
  await Promise.all([sequelizeKone.close(), sequelizeUser.close()])
  logger.close()
}
