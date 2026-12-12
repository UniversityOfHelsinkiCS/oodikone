import type { SavedCompletedCoursesSearch } from '@oodikone/shared/routes/completedCoursesOfStudents'
import type { FormattedUser } from '@oodikone/shared/types'
import { CompletedCoursesSearchModel } from '../models/kone'
import logger from '../util/logger'

const toSavedSearch = (search: CompletedCoursesSearchModel): SavedCompletedCoursesSearch => {
  const { updatedAt, createdAt, ...rest } = search
  return {
    ...rest,
    updatedAt: new Date(updatedAt).toISOString(),
  }
}

export const getSearchesByUser = async (userId: string) => {
  const searches = await CompletedCoursesSearchModel.findAll({
    where: { userId },
    order: [['updatedAt', 'DESC']],
    raw: true,
  })
  return searches.map(toSavedSearch)
}

export const getSearchById = async (user: Pick<FormattedUser, 'id' | 'isAdmin'>, id: string) => {
  const search = await CompletedCoursesSearchModel.findByPk(id, { raw: true })
  // Show all saved searches to admins
  if (!search || (search.userId !== user.id && !user.isAdmin)) {
    return null
  }
  return toSavedSearch(search)
}

export const createSearch = async (userId: string, name: string, courseCodes: string[], studentNumbers: string[]) => {
  const existing = await CompletedCoursesSearchModel.findOne({ where: { userId, name }, raw: true })
  if (existing) {
    return null
  }
  try {
    const created = await CompletedCoursesSearchModel.create({ userId, name, courseCodes, studentNumbers })
    return toSavedSearch(created)
  } catch (error) {
    logger.error(`Couldn't create completed courses search: ${error}`)
    return null
  }
}

export const updateSearch = async (userId: string, id: string, courseCodes: string[], studentNumbers: string[]) => {
  const search = await CompletedCoursesSearchModel.findOne({ where: { userId, id }, raw: true })
  if (!search) {
    return null
  }
  const updated = await search.update({ courseCodes, studentNumbers })
  return toSavedSearch(updated)
}

export const deleteSearch = async (userId: string, id: string) => {
  return await CompletedCoursesSearchModel.destroy({ where: { userId, id } })
}
