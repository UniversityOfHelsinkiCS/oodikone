import { Router } from 'express'
import { difference, intersection, uniq } from 'lodash-es'

import type { CanError } from '@oodikone/shared/routes'
import {
  type PopulationstatisticsQuery,
  type PopulationstatisticsReqBody,
  type PopulationstatisticsResBody,
  type PopulationstatisticsbycourseResBody,
  type PopulationstatisticsbycourseReqBody,
  type PopulationstatisticsbycourseParams,
  type CustomPopulationByStudentNumbersQuery,
  type CustomPopulationByStudentNumbersResBody,
  type CustomPopulationByProgrammesQuery,
  type CustomPopulationByProgrammesResBody,
  type PopulationstatisticsStudyprogrammesResBody,
  type PopulationstatisticsNonDegreeEducationsResBody,
} from '@oodikone/shared/routes/populations'
import { type FormattedUser, Unification } from '@oodikone/shared/types'
import { keyBy, mapToProviders, MAX_POPULATION_SIZE } from '@oodikone/shared/util'
import { rootOrgId } from '../config'
import { getCourseProvidersForCourses, getRelevantCourseIdMap } from '../services/courses'
import { encrypt } from '../services/encrypt'
import {
  getDegreeProgrammesOfOrganization,
  getNonDegreeEducationsOfOrganization,
  type ProgrammesOfOrganization,
} from '../services/faculty/faculty'
import { getStudentTagMap } from '../services/populations/getStudentData'
import { parseDateRangeFromParams } from '../services/populations/shared'
import { statisticsOf } from '../services/populations/statisticsOf'
import { getStudentNumbersWithStudyRights } from '../services/populations/studentNumbersWithStudyRights'
import { findByCourseAndSemesters, getStartAndEndDates } from '../services/students'
import { getFullStudyProgrammeRights, handleQueryArrays, hasFullAccessToStudentData } from '../util'
import { parseUnification } from '@oodikone/shared/types/unification'
import logger from '../util/logger'

const router = Router()

const obfuscateStuff = ({
  result,

  programme,
  combinedProgramme,

  userRoles,
  userProgrammeRights,
  studentsUserCanAccess,
}: {
  result: Awaited<ReturnType<typeof statisticsOf>>
  [key: string]: any
}): Awaited<ReturnType<typeof statisticsOf>> => {
  const hasFullAccessToStudents = hasFullAccessToStudentData(userRoles)
  const userFullProgrammeRights = getFullStudyProgrammeRights(userProgrammeRights)
  const hasFullRightsToProgramme = userFullProgrammeRights.includes(programme)
  const hasFullRightsToCombinedProgramme = userFullProgrammeRights.includes(combinedProgramme)

  if (hasFullAccessToStudents || hasFullRightsToProgramme || hasFullRightsToCombinedProgramme) {
    return result
  }

  const { criteria, students, coursestatistics } = result
  const encryptionMap = new Map<string, string>()

  return {
    criteria,
    students: students.map(student => {
      if (studentsUserCanAccess.has(student.studentNumber)) return student

      // correct year for age distribution calculation but the date is always January 1st
      const obfuscatedBirthDate = new Date(Date.UTC(new Date(student.birthdate).getUTCFullYear(), 0))
      const { iv, encryptedData: studentNumber } = encrypt(student.studentNumber)

      encryptionMap.set(student.studentNumber, studentNumber)

      return {
        ...student,

        obfuscated: true,
        iv,
        citizenships: [],
        gender_code: '',
        hasPersonalIdentityCode: null,
        studentNumber,
        firstnames: '',
        lastname: '',
        phoneNumber: '',
        name: '',
        email: '',
        secondaryEmail: '',
        sis_person_id: '',
        tags: [],
        birthdate: obfuscatedBirthDate,
      }
    }),
    coursestatistics: {
      courses: coursestatistics.courses,
      enrollments: coursestatistics.enrollments.map(enrollment => ({
        ...enrollment,
        studentnumber: encryptionMap.get(enrollment.studentnumber) ?? enrollment.studentnumber,
      })),
      credits: coursestatistics.credits.map(credit => ({
        ...credit,
        student_studentnumber: encryptionMap.get(credit.student_studentnumber) ?? credit.student_studentnumber,
      })),
    },
  }
}

router.get<never, CanError<PopulationstatisticsResBody>, PopulationstatisticsReqBody, PopulationstatisticsQuery>(
  '/populationstatistics',
  async (req, res) => {
    const { id: userId, roles: userRoles, programmeRights: userProgrammeRights, studentsUserCanAccess } = req.user
    const { programme, combinedProgramme } = req.query

    const years = handleQueryArrays(req.query.years)
    const semesters = handleQueryArrays(req.query.semesters)
    const studentStatuses = handleQueryArrays(req.query.studentStatuses ?? []) // NOTE: TRANSFERRED means transferred out of the program

    const requiredFields = [years, semesters, programme]
    if (requiredFields.some(field => !field.length)) {
      return res.status(400).json({ error: 'The query should have years, semesters and a programme defined' })
    }

    if (!semesters.every(semester => semester === 'FALL' || semester === 'SPRING')) {
      return res.status(400).json({ error: 'Semester should be either SPRING OR FALL' })
    }

    const hasCorrectStatus = (studentStatuses: (string | undefined)[]) =>
      studentStatuses.every(status => status && ['EXCHANGE', 'NONDEGREE', 'TRANSFERRED'].includes(status))

    // NOTE: This has always the length of at least 1, [undefined]
    if (studentStatuses[0] && !hasCorrectStatus(studentStatuses)) {
      return res.status(400).json({ error: 'Student status should be either EXCHANGE or NONDEGREE or TRANSFERRED' })
    }

    const hasFullAccessToStudents = hasFullAccessToStudentData(userRoles)

    const userProgrammeRightsCodes = userProgrammeRights.map(({ code }) => code)
    const hasAccessToProgramme = userProgrammeRightsCodes.includes(programme)
    const hasAccessToCombinedProgramme = userProgrammeRightsCodes.includes(combinedProgramme!)

    if (!hasFullAccessToStudents && !hasAccessToProgramme && !hasAccessToCombinedProgramme) {
      return res.status(403).json({ error: 'Trying to request unauthorized students data' })
    }

    // NOTE: Years are academic years
    const { startDate, endDate } = parseDateRangeFromParams({ semesters, years })

    const studentNumbers = await getStudentNumbersWithStudyRights({
      programmeCodes: [programme],
      startDate,
      endDate,
      studentStatuses,
    })

    const studyRights = [programme]
    const tagMap = await getStudentTagMap(studyRights, studentNumbers, userId)
    const filterCreditsAndEnrollmentsByDate = false

    const result = await statisticsOf(studentNumbers, studyRights, tagMap, filterCreditsAndEnrollmentsByDate, startDate)
    const processed = obfuscateStuff({
      result,

      programme,
      combinedProgramme,

      userRoles,
      userProgrammeRights,
      studentsUserCanAccess: new Set(studentsUserCanAccess),
    })

    return res.json(processed)
  }
)

router.get<
  never,
  CanError<PopulationstatisticsbycourseResBody>,
  PopulationstatisticsbycourseReqBody,
  PopulationstatisticsbycourseParams
>('/populationstatisticsbycourse', async (req, res) => {
  const {
    id: userId,
    roles: userRoles,
    programmeRights: userProgrammeRights,
    studentsUserCanAccess: allStudentsUserCanAccess,
  } = req.user
  const { courses, from, to, separate, unifyCourses, substitutions } = req.query

  const fullStudyProgrammeRights = getFullStudyProgrammeRights(userProgrammeRights)
  const hasAccessToCourseStats = hasFullAccessToStudentData(userRoles) || userRoles.includes('courseStatistics')
  if (!hasAccessToCourseStats && !fullStudyProgrammeRights.length) {
    return res.status(403).json({ error: 'No valid rights provided' })
  }

  const coursesArray = handleQueryArrays(courses) as string[]

  if (!coursesArray.length || !from || !to) {
    return res.status(400).json({ error: 'Missing required parameters.' })
  }

  const includeSubstitutions = substitutions === 'true'
  const isSeparate = separate === 'true'
  const unification = parseUnification(unifyCourses) ?? Unification.UNIFY

  const idToGroupIdMap = await getRelevantCourseIdMap(coursesArray, includeSubstitutions)
  const relevantCourseIds = Object.keys(idToGroupIdMap)

  const studentNumbers = await findByCourseAndSemesters(
    relevantCourseIds,
    Number(from),
    Number(to),
    isSeparate,
    unification
  )

  if (studentNumbers.size > MAX_POPULATION_SIZE) {
    logger.warn(`Attempted to load course population beyond allowed limits. ${JSON.stringify(req.query)}`)
    return res.status(400).json({ error: 'Population size too large.' }).end()
  }

  const courseProviders = await getCourseProvidersForCourses(relevantCourseIds)
  const rightsMappedToProviders = mapToProviders(fullStudyProgrammeRights)

  const studentsUserCanAccess = courseProviders.some(provider => rightsMappedToProviders.includes(provider))
    ? studentNumbers
    : new Set(allStudentsUserCanAccess)

  const { startDate, endDate } = await getStartAndEndDates(Number(from), Number(to), isSeparate)

  const studyRights = []
  const tagMap = await getStudentTagMap(studyRights, [...studentNumbers], userId)
  const filterCreditsAndEnrollmentsByDate = true
  const result = await statisticsOf(
    [...studentNumbers],
    studyRights,
    tagMap,
    filterCreditsAndEnrollmentsByDate,
    startDate?.toISOString(),
    endDate?.toISOString()
  )
  const processed = obfuscateStuff({
    result,

    userRoles,
    userProgrammeRights,
    studentsUserCanAccess,
  })

  return res.json({ ...processed, idToGroupIdMap }).end()
})

// Used in custom population and single study guidance groups
router.post<never, CanError<CustomPopulationByStudentNumbersResBody>, CustomPopulationByStudentNumbersQuery>(
  '/populationstatisticsbystudentnumbers',
  async (req, res) => {
    const { studentNumbers, tags } = req.body ?? { studentNumbers: [] }
    const { id: userId, roles, studentsUserCanAccess } = req.user

    const students = handleQueryArrays(studentNumbers ?? [])

    if (!students.length) {
      return res.status(422).json({ error: 'Body should include student numbers' })
    }

    const filteredStudentNumbers = hasFullAccessToStudentData(roles)
      ? students
      : intersection(students, studentsUserCanAccess)

    const studyProgrammeCode = tags?.studyProgramme?.split('+')[0]
    const studyRights = [studyProgrammeCode].filter(value => value !== undefined)

    const tagMap = await getStudentTagMap(studyRights, filteredStudentNumbers, userId)
    const filterCreditsAndEnrollmentsByDate = false

    const startDate = tags?.year
      ? parseDateRangeFromParams({ semesters: ['FALL', 'SPRING'], years: [tags?.year] }).startDate
      : undefined

    const result = await statisticsOf(
      filteredStudentNumbers,
      studyRights,
      tagMap,
      filterCreditsAndEnrollmentsByDate,
      startDate
    )

    const resultWithStudyProgramme = { ...result, studyProgramme: tags?.studyProgramme }
    const discardedStudentNumbers = difference(students, filteredStudentNumbers)

    res.status(200).json({ ...resultWithStudyProgramme, discardedStudentNumbers })
  }
)

// Used in custom population
router.post<never, CanError<CustomPopulationByProgrammesResBody>, CustomPopulationByProgrammesQuery>(
  '/populationstatisticsbyprogrammecodes',
  async (req, res) => {
    const { programmes: programmesParam, years: yearsParam } = req.body ?? {}
    const { id: userId, roles, studentsUserCanAccess, programmeRights: userProgrammeRights } = req.user

    const programmes = handleQueryArrays(programmesParam ?? [])
    const years = handleQueryArrays(yearsParam ?? [])

    if (!years?.length) {
      return res.status(400).json({ error: 'Programme based populations require years to be defined' })
    }

    const hasFullAccessToStudents = hasFullAccessToStudentData(roles)
    const userProgrammeRightsCodes = userProgrammeRights.map(({ code }) => code)
    const unauthorizedProgrammes = programmes.filter(code => !userProgrammeRightsCodes.includes(code))

    if (!hasFullAccessToStudents && unauthorizedProgrammes.length) {
      return res.status(403).json({ error: 'Trying to request unauthorized students data' })
    }

    const { startDate: parsedStartDate, endDate } = parseDateRangeFromParams({
      semesters: ['FALL', 'SPRING'],
      years,
    })

    const studentNumbersWithStudyRights = await getStudentNumbersWithStudyRights({
      programmeCodes: programmes,
      startDate: parsedStartDate,
      endDate,
      // Continuing education programmes (e.g. EEL) have non-degree study rights
      studentStatuses: ['NONDEGREE'],
    })

    const filteredStudentNumbers = hasFullAccessToStudents
      ? studentNumbersWithStudyRights
      : intersection(studentNumbersWithStudyRights, studentsUserCanAccess)

    const studyRights = programmes

    const tagMap = await getStudentTagMap(studyRights, filteredStudentNumbers, userId)
    const filterCreditsAndEnrollmentsByDate = false

    const result = await statisticsOf(
      filteredStudentNumbers,
      studyRights,
      tagMap,
      filterCreditsAndEnrollmentsByDate,
      parsedStartDate
    )

    res.status(200).json(result)
  }
)

const filterByProgrammeRights = (
  programmes: ProgrammesOfOrganization,
  { roles, programmeRights }: Pick<FormattedUser, 'roles' | 'programmeRights'>
) => {
  if (hasFullAccessToStudentData(roles)) return programmes

  const allRights = uniq(programmeRights.map(programme => programme.code))
  if (allRights.includes('KH90_001') || allRights.includes('MH90_001')) {
    allRights.push('KH90_001', 'MH90_001')
  }
  return programmes.filter(programme => allRights.includes(programme.code))
}

router.get<never, PopulationstatisticsStudyprogrammesResBody>(
  '/populationstatistics/studyprogrammes',
  async (req, res) => {
    const programmes = await getDegreeProgrammesOfOrganization(rootOrgId, false)
    res.json({
      allProgrammes: keyBy(programmes, 'code'),
      filteredProgrammes: keyBy(filterByProgrammeRights(programmes, req.user), 'code'),
    })
  }
)

router.get<never, PopulationstatisticsNonDegreeEducationsResBody>(
  '/populationstatistics/nondegreeeducations',
  async (req, res) => {
    const nonDegreeEducations = await getNonDegreeEducationsOfOrganization(rootOrgId)
    res.json(keyBy(filterByProgrammeRights(nonDegreeEducations, req.user), 'code'))
  }
)

export default router
