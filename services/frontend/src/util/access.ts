import { intersection } from 'lodash-es'

import { DetailedProgrammeRights, Role } from '@oodikone/shared/types'

export const checkUserAccess = (requiredRoles: Role[], roles: Role[]) => {
  return intersection(requiredRoles, roles).length > 0
}

export const getStudyProgrammeRights = (programmeRights: DetailedProgrammeRights[] = []) => {
  return programmeRights.map(({ code }) => code)
}

export const getFullStudyProgrammeRights = (programmeRights: DetailedProgrammeRights[] = []) => {
  return programmeRights.filter(({ limited }) => !limited).map(({ code }) => code)
}

export const hasAccessToAllCourseStats = (roles: Role[], studyProgrammeRights: string[]) => {
  return (!!roles && roles.some(role => ['admin', 'fullSisuAccess'].includes(role))) || studyProgrammeRights.length > 0
}

export const hasFullAccessToTeacherData = (roles: Role[], iamGroups: string[]) => {
  return (
    roles.some(role => role === 'admin') ||
    iamGroups.some(iamGroup => ['hy-dekaanit', 'hy-varadekaanit-opetus'].includes(iamGroup))
  )
}

export const hasAccessToProgrammePopulation = (
  combinedProgramme: string,
  fullAccessToStudentData: boolean,
  studyProgramme: string,
  studyProgrammeRights: string[]
) => {
  return (
    fullAccessToStudentData ||
    studyProgrammeRights.includes(studyProgramme) ||
    studyProgrammeRights.includes(combinedProgramme)
  )
}
