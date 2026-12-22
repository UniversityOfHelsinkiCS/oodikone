export type RouteRequirements = {
  userId?: string
  roles?: string[]
  requireProgrammeRights?: boolean
  programmeRights?: string[]
  iamGroups?: string[]
}

export type Programme = {
  code: string
  limited: boolean
  isIamBased: boolean
}

export type UserInfo = {
  userId?: string
  roles?: string[]
  programmeRights?: Programme[]
  iamGroups?: string[]
}

export const baseRoutes: [string, RouteRequirements][] = [
  ['/', {}],
  ['/changelog', {}],
  ['/completedcoursessearch', { roles: ['fullSisuAccess', 'courseStatistics', 'studyGuidanceGroups'] }],
  ['/university', {}],
  ['/feedback', {}],
  ['/populations', { roles: ['fullSisuAccess'], programmeRights: [] }],
  ['/study-programme', { roles: ['fullSisuAccess'], programmeRights: [] }],
  // TODO: This should probably be allowed for user with programmeRight, not only fullSisuAccess
  ['/study-programme/KH50_001', { roles: ['fullSisuAccess'], programmeRights: [] }],
  ['/coursepopulation', { roles: ['fullSisuAccess'], programmeRights: [] }],
  ['/users', { roles: ['admin'] }],
  ['/users/334', { roles: ['admin'] }],
  ['/updater', { roles: ['admin'] }],
  ['/coursestatistics', { roles: ['fullSisuAccess', 'courseStatistics'], programmeRights: [] }],
  ['/faculties', { roles: ['fullSisuAccess', 'facultyStatistics'] }],
  ['/faculties/hy-org-1000000911', { roles: ['fullSisuAccess', 'facultyStatistics'] }],
  ['/students', { roles: ['fullSisuAccess', 'studyGuidanceGroups'], programmeRights: [] }],
  ['/students/545400', { roles: ['fullSisuAccess', 'studyGuidanceGroups'], programmeRights: [] }],
  ['/custompopulation', { roles: ['fullSisuAccess', 'studyGuidanceGroups'], programmeRights: [] }],
  ['/teachers', { roles: ['teachers'] }],
  ['/teachers/hy-hlo-1463447', { roles: ['teachers'] }],
  ['/studyguidancegroups', { roles: ['studyGuidanceGroups'] }],
  ['/studyguidancegroups/otm-b3b52ff5-88f6-4d52-bd18-0588023b6322', { userId: '', roles: ['studyGuidanceGroups'] }],
  ['/close-to-graduation', { roles: ['fullSisuAccess', 'studyGuidanceGroups'] }],
  ['/close-to-graduation/legacy', { roles: ['fullSisuAccess', 'studyGuidanceGroups'] }],
  ['/languagecenterview', { iamGroups: ['grp-kielikeskus-esihenkilot'] }],
]
