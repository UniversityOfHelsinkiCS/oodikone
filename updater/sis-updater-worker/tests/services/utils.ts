import { dbConnections } from '@/db/connection'
import { Student } from '@/db/models/index'
import logger from '@/utils/logger'
import { redisClient } from '@/utils/redis'

export const connectToDatabases = async () => {
  logger.silent = true

  const connected = new Promise((resolve, reject) => {
    dbConnections.once('connect', resolve)
    dbConnections.once('error', reject)
  })
  await dbConnections.connect()
  await connected
}

export const closeConnections = async () => {
  await Promise.all([dbConnections.knex.destroy(), dbConnections.sequelize.close(), redisClient.close()])
}

export const createTestStudent = async (studentnumber: string) => {
  await Student.upsert({ studentnumber })
}

export const deleteTestStudent = async (studentnumber: string) => {
  await Student.destroy({ where: { studentnumber } })
}
