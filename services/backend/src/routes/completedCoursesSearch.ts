import { Router } from 'express'
import { difference, intersection } from 'lodash-es'

import { CanError } from '@oodikone/shared/routes'
import type {
  CompletedCoursesReq,
  CompletedCoursesRes,
  CreateCompletedCoursesSearchReq,
  SavedCompletedCoursesSearch,
} from '@oodikone/shared/routes/completedCoursesOfStudents'
import type { FormattedUser } from '@oodikone/shared/types'
import { tryCatch } from '@oodikone/shared/util'
import { getCompletedCourses } from '../services/completedCoursesSearch'
import {
  createSearch,
  deleteSearch,
  getSearchById,
  getSearchesByUser,
  updateSearch,
} from '../services/completedCoursesSearches'
import { hasFullAccessToStudentData } from '../util'
import { getImporterClient } from '../util/importerClient'
import logger from '../util/logger'

const router = Router()

const importerClient = getImporterClient()

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every(item => typeof item === 'string')

const isValidSearchId = (id: string) => /^\d+$/.test(id)

const searchCompletedCourses = async (
  user: FormattedUser,
  studentNumbers: string[],
  courseCodes: string[]
): Promise<CompletedCoursesRes> => {
  const { roles, studentsUserCanAccess, sisPersonId: teacherId } = user

  // Teachers can also get rights to students via Importer if
  // the students have enrolled to their courses in last 8 months
  // (acual logic a bit different, see Importer)
  const { data: teacherRightsToStudents, error } = importerClient
    ? await tryCatch<{ data: string[] }>(importerClient.post('/teacher-rights/', { teacherId, studentNumbers }))
    : { data: null, error: null }

  if (error) {
    logger.error(`Importer teacher-rights request failed with message: ${error?.message}`)
  } else if (teacherRightsToStudents && Array.isArray(teacherRightsToStudents.data)) {
    studentsUserCanAccess.push(...teacherRightsToStudents.data)
  }

  const filteredStudentNumbers = hasFullAccessToStudentData(roles)
    ? studentNumbers
    : intersection(studentNumbers, studentsUserCanAccess)

  const completedCourses = await getCompletedCourses(filteredStudentNumbers, courseCodes)
  const discardedStudentNumbers = difference(
    studentNumbers,
    completedCourses.students.map(student => student.studentNumber)
  )

  return { discardedStudentNumbers, ...completedCourses }
}

router.post<never, CanError<CompletedCoursesRes>, CompletedCoursesReq>('/', async (req, res) => {
  const { studentNumbers = [], courseCodes = [] } = req.body ?? {}

  if (!isStringArray(studentNumbers)) {
    return res.status(400).json({ error: 'Student numbers had incorrect format' })
  }
  if (!isStringArray(courseCodes)) {
    return res.status(400).json({ error: 'Courses had incorrect format' })
  }

  return res.json(await searchCompletedCourses(req.user, studentNumbers, courseCodes))
})

router.get<never, SavedCompletedCoursesSearch[]>('/searches', async (req, res) => {
  return res.json(await getSearchesByUser(req.user.id))
})

type SearchParams = { id: string }

router.get<SearchParams, CanError<SavedCompletedCoursesSearch>>('/searches/:id', async (req, res) => {
  const { id } = req.params
  if (!isValidSearchId(id)) {
    return res.status(404).json({ error: 'Saved search could not be found' })
  }
  const search = await getSearchById(req.user, id)
  if (!search) {
    return res.status(404).json({ error: 'Saved search could not be found' })
  }
  return res.json(search)
})

router.post<never, CanError<SavedCompletedCoursesSearch>, CreateCompletedCoursesSearchReq>(
  '/searches',
  async (req, res) => {
    const { name, courseCodes = [], studentNumbers = [] } = req.body ?? {}
    if (!name) {
      return res.status(400).json({ error: 'Name missing' })
    }
    if (!isStringArray(courseCodes) || !isStringArray(studentNumbers)) {
      return res.status(400).json({ error: 'Course codes or student numbers had incorrect format' })
    }
    const createdSearch = await createSearch(req.user.id, name, courseCodes, studentNumbers)
    if (!createdSearch) {
      return res.status(400).json({ error: 'Failed to create a saved search' })
    }
    return res.status(201).json(createdSearch)
  }
)

router.put<SearchParams, CanError<SavedCompletedCoursesSearch>, CompletedCoursesReq>(
  '/searches/:id',
  async (req, res) => {
    const { id } = req.params
    if (!isValidSearchId(id)) {
      return res.status(404).json({ error: 'Saved search could not be found' })
    }
    const { courseCodes = [], studentNumbers = [] } = req.body ?? {}
    if (!isStringArray(courseCodes) || !isStringArray(studentNumbers)) {
      return res.status(400).json({ error: 'Course codes or student numbers had incorrect format' })
    }

    const updatedSearch = await updateSearch(req.user.id, id, courseCodes, studentNumbers)
    if (!updatedSearch) {
      return res.status(404).json({ error: 'Saved search could not be found' })
    }
    return res.json(updatedSearch)
  }
)

router.delete<SearchParams, CanError<string>>('/searches/:id', async (req, res) => {
  const { id: searchId } = req.params
  if (!isValidSearchId(searchId)) {
    return res.status(404).json({ error: 'Search could not be found' })
  }
  const { id: userId } = req.user
  const deletedCount = (await deleteSearch(userId, searchId)) ?? 0
  if (!deletedCount) {
    return res.status(404).json({ error: 'Search could not be found' })
  }
  return res.json(searchId)
})

export default router
