import { Request, Response, Router } from 'express'

import type { FormattedUser } from '@oodikone/shared/types'
import {
  getCriteria,
  saveYearlyCourseCriteria,
  saveYearlyCreditCriteria,
} from '../services/studyProgramme/studyProgrammeCriteria'
import { getFullStudyProgrammeRights, hasFullAccessToStudentData } from '../util'

const router = Router()

const canEditCriteria = ({ roles, programmeRights }: FormattedUser, programmeCode: string) =>
  hasFullAccessToStudentData(roles) || getFullStudyProgrammeRights(programmeRights).includes(programmeCode)

interface StudyProgrammeCriteriaRequest extends Request {
  query: {
    programmeCode: string
  }
}

router.get('/', async (req: StudyProgrammeCriteriaRequest, res: Response) => {
  const studyProgramme = req.query.programmeCode
  if (studyProgramme !== '' && !studyProgramme) {
    return res.status(422).end()
  }
  const studyProgrammeCriteria = await getCriteria(studyProgramme)
  return res.json(studyProgrammeCriteria)
})

interface CriteriaCoursesRequest extends Request {
  body: {
    code: string
    courseGroupIds: string[]
    year: number
  }
}

router.post('/courses', async (req: CriteriaCoursesRequest, res: Response) => {
  const { code, courseGroupIds, year } = req.body

  if (!canEditCriteria(req.user, code)) return res.status(403).end()
  if (!code || !courseGroupIds || !year) return res.status(400).end()

  const studyProgrammeCriteria = await saveYearlyCourseCriteria(code, courseGroupIds, year)
  if (!studyProgrammeCriteria) return res.status(404).end()

  return res.status(201).end()
})

interface CriteriaCreditsRequest extends Request {
  body: {
    code: string
    credits: Record<string, string>
  }
}

router.post('/credits', async (req: CriteriaCreditsRequest, res: Response) => {
  const { code, credits } = req.body

  if (!canEditCriteria(req.user, code)) return res.status(403).end()
  if (!code || !credits) return res.status(400).end()

  const studyProgrammeCriteria = await saveYearlyCreditCriteria(code, credits)
  if (!studyProgrammeCriteria) return res.status(404).end()

  return res.status(201).end()
})

export default router
