import { getLatestSnapshot, isActive, getActiveSnapshot, getLatestActiveSnapshot } from '../utils/index'
import logger from '../utils/logger'
import { dbConnections } from './connection'

/**
 * @param {string} table - Table this function is trying to query against
 * @param {string} id - Single id
 * @param {string} [col] - Id column in the table
 *
 * @returns {Promise<T>} Where T is the query result object
 */
export const selectOneById = async (table: string, id: string, col = 'id') =>
  dbConnections.knex(table).where(col, id).first()

/**
 * @param {string} table - Table this function is trying to query against
 * @param {string} id - Single id
 * @param {string} [col] - Id column in the table
 *
 * @returns {Promise<T>} Where T is the query result object
 */
export const selectLastById = async (table: string, id: string, col = 'id') =>
  (await dbConnections.knex(table).where(col, id)).at(-1)

/**
 * @param {string} table - Table this function is trying to query against
 * @param {string[]} ids - Array of ids
 * @param {string} [col] - Id column in the table
 *
 * @returns {Promise<T[]>} Where T is the query result object
 */
export const selectFromByIds = async (table: string, ids: string[], col = 'id') =>
  dbConnections.knex(table).whereIn(col, ids)

/**
 * @param {string} table - Table this function is trying to query against
 * @param {string[]} ids - Array of ids
 * @param {string} [col] - Id column in the table
 * @param {string} [by]  - Column the result will be sorted by
 * @param {string} [order] - The order the sort column will be sorted in
 *
 * @returns {Promise<T[]>} Where T is the query result object
 */
export const selectFromByIdsOrderBy = async (
  table: string,
  ids: string[],
  col = 'id',
  by = 'id',
  order: 'asc' | 'desc' = 'asc'
) => dbConnections.knex(table).whereIn(col, ids).orderBy(by, order)

/**
 * @param {string} table - Table this function is trying to query against
 *
 * @returns {Promise<T[]>} Where T is the query result object
 */
export const selectAllFrom = async (table: string) => dbConnections.knex(table)

/**
 * @param {string} table - Table this function is trying to query against
 *
 * @returns {Promise<T[]>} Where T is the query result object
 */
export const selectAllFromSnapshots = async (table: string) =>
  (
    await dbConnections.knex
      .select(dbConnections.knex.raw(`array_agg(to_json(${table}.*)) as data`))
      .from(table)
      .groupBy('id')
  )
    .map(({ data }) => getLatestSnapshot(data))
    .filter(s => !!s)
    .filter(isActive)

/**
 * @param {string} table - Table this function is trying to query against
 * @param {string[]} ids - Array of ids
 * @param {string} [col] - Id column in the table
 *
 * @returns {Promise<T[]>} Where T is the query result object
 */
export const selectFromSnapshotsByIds = async (table: string, ids: string[], col = 'id') =>
  (
    await dbConnections.knex
      .select(dbConnections.knex.raw(`array_agg(to_json(${table}.*)) as data`))
      .from(table)
      .whereIn(col, ids)
      .groupBy('id')
  )
    .map(({ data }) => getLatestSnapshot(data))
    .filter(s => !!s)
    .filter(isActive)

/**
 * @param {string} table - Table this function is trying to query against
 * @param {string[]} ids - Array of ids
 * @param {string} [col] - Id column in the table
 *
 * @returns {Promise<T[]>} Where T is the query result object
 */
export const selectLatestActiveFromSnapshotsByIds = async (table: string, ids: string[], col = 'id') =>
  (
    await dbConnections.knex
      .select(dbConnections.knex.raw(`array_agg(to_json(${table}.*)) as data`))
      .from(table)
      .whereIn(col, ids)
      .groupBy('id')
  )
    .map(({ data }) => getLatestActiveSnapshot(data))
    .filter(s => !!s)

/**
 * @param {string} table - Table this function is trying to query against
 * @param {string[]} ids - Array of ids
 * @param {string} [col] - Id column in the table
 *
 * @returns {Promise<T[]>} Where T is the query result object
 */
export const selectFromActiveSnapshotsByIds = async (table: string, ids: string[], col = 'id') =>
  (
    await dbConnections.knex
      .select(dbConnections.knex.raw(`array_agg(to_json(${table}.*)) as data`))
      .from(table)
      .whereIn(col, ids)
      .groupBy('id')
  )
    .map(({ data }) => getActiveSnapshot(data))
    .filter(s => !!s)

// TODO: Type this
const getColumnsToUpdate = (model, keys: string[]) => Object.keys(model.rawAttributes).filter(a => !keys.includes(a))

/**
 * @param {import('sequelize').Model<T>} model - Model for the bulkCreate
 * @param {import('sequelize').InferCreationAttributes<model>[]} entities - Model creation entity array
 * @param {?import('sequelize').Transaction} [transaction] - Query transaction type
 * @param {string[]} [properties] - Columns used for bulkCreate
 * @param {boolean} [upsertStyle] - Use upsert for the creation
 * @param {string} [findBy] - If upsertStyle is false, use findBy to findOrCreate
 */
export const bulkCreate = async (
  model,
  entities,
  transaction = null,
  properties: string[] = ['id'],
  upsertStyle = true,
  findBy = 'id'
) => {
  try {
    /** @type {import('sequelize').BulkCreateOptions<model>} */
    const options = upsertStyle
      ? { updateOnDuplicate: getColumnsToUpdate(model, properties), transaction }
      : { ignoreDuplicates: true, transaction }
    await model.bulkCreate(entities, options)
  } catch (bulkError) {
    logger.warn(`Bulk create into ${model.name} failed, retrying ${entities.length} entities one by one`, {
      error: bulkError instanceof Error ? bulkError.toString() : bulkError,
    })
    const failures: any[] = []
    for (const entity of entities) {
      try {
        if (upsertStyle) await model.upsert(entity, { fields: getColumnsToUpdate(model, properties) })
        else {
          const whereClause = {}
          whereClause[findBy] = entity[findBy]
          await model.findOrCreate({
            where: whereClause,
            defaults: entity,
          })
        }
      } catch (error: any) {
        // Skip errors with credits pointing to non-existent course_ids. Credit just doesn't get created
        if (
          error.name === 'SequelizeForeignKeyConstraintError' &&
          error.parent.constraint === 'credit_course_id_fkey'
        ) {
          logger.warn('Skipping credit with course_id pointing to non-existent course', {
            attainment_id: entity?.id,
            course_id: entity?.course_id,
          })
          // Skip errors where that credit was not created and other rows in teacher_credits reference it
        } else if (
          error.name === 'SequelizeForeignKeyConstraintError' &&
          error.parent.constraint === 'credit_teachers_credit_id_fkey'
        ) {
          logger.warn("Skipping adding teacher's credit with missing credit_id", { entity })
        } else {
          logger.error(`Single-entity upsert failed. ${error.name?.startsWith('Sequelize') ? error.toString() : ''}`, {
            error,
            entity,
          })
          // Do not throw here: a single bad entity must not stop the rest of the batch from being retried, else
          // every entity after it in iteration order is silently left unprocessed
          failures.push({ entity, error })
        }
      }
    }

    if (failures.length > 0) {
      throw new AggregateError(
        failures,
        `${failures.length}/${entities.length} entities failed to upsert into ${model.name}`
      )
    }
  }
}
