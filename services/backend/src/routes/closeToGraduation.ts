import { Router } from 'express'

import type { CloseToGraduationResBody } from '@oodikone/shared/routes/closeToGraduation'
import { getCloseToGraduationData } from '../services/populations/closeToGraduation'
import { getAllStudentsUserHasInGroups } from '../services/studyGuidanceGroups'
import { getFullStudyProgrammeRights, hasFullAccessToStudentData } from '../util'

const router = Router()

router.get<never, CloseToGraduationResBody>('/', async (req, res) => {
  const { user } = req
  if (
    !hasFullAccessToStudentData(user.roles) &&
    !user.roles.includes('studyGuidanceGroups') &&
    !getFullStudyProgrammeRights(user.programmeRights).length
  ) {
    return res.status(403).end()
  }
  if (!hasFullAccessToStudentData(user.roles) && user.roles.includes('studyGuidanceGroups')) {
    const studentNumbers = await getAllStudentsUserHasInGroups(user.sisPersonId)
    const result = await getCloseToGraduationData(studentNumbers)

    return res.json(result)
  }

  if (!hasFullAccessToStudentData(user.roles)) {
    const result = await getCloseToGraduationData(user.studentsUserCanAccess)

    return res.json(result)
  }

  const result = await getCloseToGraduationData()
  return res.json(result)
})

export default router
