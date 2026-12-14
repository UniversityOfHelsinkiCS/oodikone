import { Router } from 'express'

import { Graduated, SpecialGroups, YearType } from '@oodikone/shared/types'
import { CreditStatsPayload } from '@oodikone/shared/types/studyProgramme'
import {
  getBasicStats,
  setBasicStats,
  getGraduationStats,
  setGraduationStats,
  getStudyTrackStats,
  setStudyTrackStats,
} from '../services/analyticsService'
import { getCreditsProduced } from '../services/providerCredits'
import { getBasicStatsForStudytrack } from '../services/studyProgramme/studyProgrammeBasics'
import { getStudyProgrammeCoursesForStudyTrack } from '../services/studyProgramme/studyProgrammeCourses'
import { getStudyProgrammeStatsForColorizedCoursesTable } from '../services/studyProgramme/studyProgrammeCoursesBySemester'
import { getGraduationStatsForStudyTrack } from '../services/studyProgramme/studyProgrammeGraduations'
import { updateBasicView, updateStudyTrackView } from '../services/studyProgramme/studyProgrammeUpdates'
import { getStudyRightsInProgramme, getStudyTracksForProgramme } from '../services/studyProgramme/studyRightFinders'
import { getStudyTrackStatsForStudyProgramme } from '../services/studyProgramme/studyTrackStats'
import { now } from '../util/clock'
import logger from '../util/logger'
import { logInfoForGrafana } from '../util/logInfoForGrafana'
import { yearToYearCode } from '@oodikone/shared/util'
import { handleQueryArrays, hasFullAccessToStudentData } from '../util'

const router = Router()

type StudyProgrammeParams = { id: string }
type UpdateStudyProgrammeQuery = { combinedProgramme: string }
type CreditStatsQuery = {
  codes: string[]
  specialGroups: SpecialGroups
  yearType: YearType
}

router.get<StudyProgrammeParams, unknown, never, CreditStatsQuery>('/creditstats', async (req, res) => {
  const { roles: userRoles, programmeRights: userProgrammeRights } = req.user
  const { specialGroups, yearType } = req.query
  const codes = handleQueryArrays(req.query.codes)

  const hasFullAccessToStudents = hasFullAccessToStudentData(userRoles)
  const userProgrammeRightCodes = userProgrammeRights.map(({ code }) => code)
  if (!hasFullAccessToStudents && !codes.every(code => userProgrammeRightCodes.includes(code)))
    return res.status(401).json({ error: 'User has no rights to programme' })

  const stats: CreditStatsPayload = {}
  for (const code of codes) {
    stats[code] = await getCreditsProduced(code, yearType === 'ACADEMIC_YEAR', specialGroups === 'SPECIAL_INCLUDED')
  }
  return res.json(stats)
})

type StatsRequestQuery = {
  yearType: YearType
  specialGroups: SpecialGroups
  combinedProgramme: string
}

router.get<StudyProgrammeParams, unknown, never, StatsRequestQuery>('/:id/basicstats', async (req, res) => {
  const code = req.params.id
  const { roles: userRoles, programmeRights: userProgrammeRights } = req.user
  const { yearType, specialGroups, combinedProgramme } = req.query

  const userProgrammeRightCodes = userProgrammeRights.map(({ code }) => code)
  const hasFullAccessToStudents = hasFullAccessToStudentData(userRoles)
  if (
    !hasFullAccessToStudents &&
    ![code, combinedProgramme].filter(Boolean).every(code => userProgrammeRightCodes.includes(code))
  )
    return res.status(401).json({ error: 'User has no rights to all required programmes' })

  if (!code) {
    return res.status(422).end()
  }

  void logInfoForGrafana(code, combinedProgramme)
  const data = await getBasicStats(code, combinedProgramme, yearType, specialGroups)
  if (data) {
    return res.json(data)
  }

  const updatedStats = await getBasicStatsForStudytrack({
    studyProgramme: code,
    combinedProgramme,
    settings: {
      isAcademicYear: yearType === 'ACADEMIC_YEAR',
      includeAllSpecials: specialGroups === 'SPECIAL_INCLUDED',
    },
  })
  if (updatedStats) {
    await setBasicStats(updatedStats, yearType, specialGroups)
  }
  return res.json(updatedStats)
})

router.get<StudyProgrammeParams, unknown, never, StatsRequestQuery>('/:id/graduationstats', async (req, res) => {
  const code = req.params.id
  const { roles: userRoles, programmeRights: userProgrammeRights } = req.user
  const { yearType, specialGroups, combinedProgramme } = req.query
  if (!code) {
    return res.status(422).end()
  }

  const userProgrammeRightCodes = userProgrammeRights.map(({ code }) => code)

  const hasFullAccessToStudents = hasFullAccessToStudentData(userRoles)
  if (
    !hasFullAccessToStudents &&
    ![code, combinedProgramme].filter(Boolean).every(code => userProgrammeRightCodes.includes(code))
  )
    return res.status(401).json({ error: 'User has no rights to all required programmes' })

  const data = await getGraduationStats(code, combinedProgramme, yearType, specialGroups)
  if (data) {
    return res.json(data)
  }

  const updatedStats = await getGraduationStatsForStudyTrack({
    studyProgramme: code,
    combinedProgramme,
    settings: {
      isAcademicYear: yearType === 'ACADEMIC_YEAR',
      includeAllSpecials: specialGroups === 'SPECIAL_INCLUDED',
    },
  })
  if (updatedStats) {
    await setGraduationStats(updatedStats, yearType, specialGroups)
  }

  return res.json(updatedStats)
})

type CourseStatsQuery = {
  combinedProgramme: string
  yearType: YearType
  fromYearCode?: string
  toYearCode?: string
}

router.get<StudyProgrammeParams, unknown, never, CourseStatsQuery>('/:id/coursestats', async (req, res) => {
  const code = req.params.id
  const { roles: userRoles, programmeRights: userProgrammeRights } = req.user
  const { combinedProgramme, yearType, fromYearCode, toYearCode } = req.query

  const userProgrammeRightCodes = userProgrammeRights.map(({ code }) => code)

  const hasFullAccessToStudents = hasFullAccessToStudentData(userRoles)
  if (
    !hasFullAccessToStudents &&
    ![code, combinedProgramme].filter(Boolean).every(code => userProgrammeRightCodes.includes(code))
  )
    return res.status(401).json({ error: 'User has no rights to all required programmes' })

  const date = now()
  date.setHours(23, 59, 59, 999)
  void logInfoForGrafana(code, combinedProgramme)
  try {
    const data = await getStudyProgrammeCoursesForStudyTrack(
      date.getTime(),
      code,
      yearType,
      combinedProgramme,
      fromYearCode ?? '1', // 1950
      toYearCode ?? yearToYearCode(now().getFullYear()).toString() // Current year
    )
    return res.json(data)
  } catch (error) {
    logger.error({ message: `Failed to get code ${code} programme courses stats`, meta: `${error}` })
  }
})

type StudyTrackStatsQuery = {
  graduated: Graduated
  specialGroups: SpecialGroups
  combinedProgramme: string
}

router.get<StudyProgrammeParams, unknown, never, StudyTrackStatsQuery>('/:id/studytrackstats', async (req, res) => {
  const code = req.params.id
  const { roles: userRoles, programmeRights: userProgrammeRights } = req.user
  const { specialGroups, combinedProgramme } = req.query
  if (!code) {
    return res.status(422).end()
  }

  const userProgrammeRightCodes = userProgrammeRights.map(({ code }) => code)

  const hasFullAccessToStudents = hasFullAccessToStudentData(userRoles)
  if (
    !hasFullAccessToStudents &&
    ![code, combinedProgramme].filter(Boolean).every(code => userProgrammeRightCodes.includes(code))
  )
    return res.status(401).json({ error: 'User has no rights to all required programmes' })

  void logInfoForGrafana(code, combinedProgramme)
  const data = await getStudyTrackStats(code, combinedProgramme, specialGroups)
  if (data) {
    return res.json(data)
  }

  const studyRightsOfProgramme = await getStudyRightsInProgramme(code, false, true)
  const updated = await getStudyTrackStatsForStudyProgramme({
    studyProgramme: code,
    combinedProgramme,
    settings: {
      specialGroups: specialGroups === 'SPECIAL_INCLUDED',
    },
    studyRightsOfProgramme,
  })

  if (updated) {
    await setStudyTrackStats(updated, specialGroups)
    return res.json(updated)
  }

  return res.status(500).end()
})

router.get<StudyProgrammeParams>('/:id/colorizedtablecoursestats', async (req, res) => {
  const code = req.params.id
  const { roles: userRoles, programmeRights: userProgrammeRights } = req.user

  const userProgrammeRightCodes = userProgrammeRights.map(({ code }) => code)

  const hasFullAccessToStudents = hasFullAccessToStudentData(userRoles)
  if (!hasFullAccessToStudents && !userProgrammeRightCodes.includes(code))
    return res.status(401).json({ error: 'User has no rights to programme' })

  try {
    const data = await getStudyProgrammeStatsForColorizedCoursesTable(code)
    return res.json(data)
  } catch (error) {
    logger.error({ message: `Failed to get code ${code} colorized table course stats`, meta: `${error}` })
  }
})

router.get<StudyProgrammeParams>('/:id/studytracks', async (req, res) => {
  const code = req.params.id
  const { roles: userRoles, programmeRights: userProgrammeRights } = req.user

  const userProgrammeRightCodes = userProgrammeRights.map(({ code }) => code)

  const hasFullAccessToStudents = hasFullAccessToStudentData(userRoles)
  if (!hasFullAccessToStudents && !userProgrammeRightCodes.includes(code))
    return res.status(401).json({ error: 'User has no rights to programme' })

  if (!code) return res.status(422).end()

  try {
    const data = await getStudyTracksForProgramme(code)
    return res.json(data)
  } catch (error) {
    logger.error({ message: `Failed to get study tracks for degree programme ${code}`, meta: `${error}` })
  }
})

router.get<StudyProgrammeParams, unknown, never, UpdateStudyProgrammeQuery>(
  '/:id/update_basicview',
  async (req, res) => {
    const code = req.params.id
    const combinedProgramme = req.query?.combinedProgramme ?? ''
    const { roles: userRoles } = req.user

    if (!userRoles.includes('admin')) return res.status(401).json({ error: 'User has no permissions' })

    if (!code) return res.status(400).json({ error: 'Missing code' })

    try {
      const result = await updateBasicView(code, combinedProgramme)
      return res.json(result)
    } catch (error) {
      const message = `Failed to update basic stats for programme ${code}${combinedProgramme ? `+${combinedProgramme}` : ''}`
      logger.error(message, { error })
      return res.status(500).json({ error: message })
    }
  }
)

router.get<StudyProgrammeParams, unknown, never, UpdateStudyProgrammeQuery>(
  '/:id/update_studytrackview',
  async (req, res) => {
    const code = req.params.id
    const combinedProgramme = req.query?.combinedProgramme ?? ''
    const { roles: userRoles } = req.user

    if (!userRoles.includes('admin')) return res.status(401).json({ error: 'User has no permissions' })

    if (!code) return res.status(400).json({ error: 'Missing code' })

    try {
      const result = await updateStudyTrackView(code, combinedProgramme)
      return res.json(result)
    } catch (error) {
      const message = `Failed to update study track stats for programme ${code}${combinedProgramme ? `+${combinedProgramme}` : ''}`
      logger.error(message, { error })
      return res.status(500).json({ error: message })
    }
  }
)

export default router
