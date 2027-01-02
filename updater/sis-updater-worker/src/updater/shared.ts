import { each } from 'async'

import { selectAllFrom, selectAllFromSnapshots } from '../db/index'
import { Semester, Organization, CREDIT_TYPE_CODES } from '../db/models/index'
import { redisClient, lock as redisLock } from '../utils/redis'

const getRedisJSON = async (key: string) => JSON.parse((await redisClient.get(key))!)
const setRedisJSON = async (key: string, value) => redisClient.set(key, JSON.stringify(value))

const TIME_LIMIT_BETWEEN_RELOADS = 1000 * 60 * 30
const REDIS_INITIALIZED = 'INITIALIZED'
const SHARED_LOCK = 'SHARED_LOCK'
const FIRST_SEMESTER_START_YEAR = 1950

let loadedAt: number | null = null

const localMapToRedisKey = {
  daysToSemesters: 'DAYS_TO_SEMESTERS',
  educationTypes: 'EDUCATION_TYPES',
  organisationIdToCode: 'ORGANISATION_ID_TO_CODE',
  educationIdToEducation: 'EDUCATION_ID_TO_EDUCATION',
  gradeScaleIdToGradeIdsToGrades: 'GRADE_SCALE_ID_TO_GRADE_SCALE_IDS_TO_GRADES',
  orgToUniOrgId: 'ORG_TO_UNI_ORG_ID',
  startYearToSemesters: 'START_YEAR_TO_SEMESTERS',
  countries: 'COUNTRIES',
}

const localMaps: Record<keyof typeof localMapToRedisKey, any> = {
  daysToSemesters: null,
  educationTypes: null,
  organisationIdToCode: null,
  educationIdToEducation: null,
  gradeScaleIdToGradeIdsToGrades: null,
  orgToUniOrgId: null,
  startYearToSemesters: null,
  countries: null,
}

const loadMapsFromRedis = async () =>
  await each(Object.entries(localMapToRedisKey), async ([localMap, redisKey]: [any, string]) => {
    localMaps[localMap] = await getRedisJSON(redisKey)
  })

const initDaysToSemesters = async () => {
  const semesters = await Semester.findAll()
  await setRedisJSON(
    localMapToRedisKey.daysToSemesters,
    semesters.reduce((res, curr) => {
      // If there is a semester with no start date, it will devour all other
      // semesters to its end date,
      // NOTE: This can be removed if semester's dates are always defined
      if (!curr.startdate || !curr.enddate) return res

      const start = new Date(curr.startdate).getTime()
      const end = new Date(curr.enddate).getTime() - 1

      for (let i = start; i < end; i += 1000 * 60 * 60 * 24) {
        const newDay = new Date(i)
        res[newDay.toDateString()] = {
          semestercode: curr.semestercode,
          composite: curr.composite,
        }
      }
      return res
    }, {})
  )
}

export const getSemesterByDate = (date: Date) => localMaps.daysToSemesters[date.toDateString()]

const initEducationTypes = async () =>
  setRedisJSON(
    localMapToRedisKey.educationTypes,
    (await selectAllFrom('education_types')).reduce((acc, curr) => {
      acc[curr.id] = curr
      return acc
    }, {})
  )

export const getEducationType = (id: string) => localMaps.educationTypes[id]

const initOrganisationIdToCode = async () =>
  setRedisJSON(
    localMapToRedisKey.organisationIdToCode,
    (await Organization.findAll()).reduce((acc, curr) => {
      acc[curr.id] = curr.code
      return acc
    }, {})
  )

export const getOrganisationCode = (id: string) => localMaps.organisationIdToCode[id]

const initEducationIdToEducation = async () =>
  setRedisJSON(
    localMapToRedisKey.educationIdToEducation,
    (await selectAllFrom('educations')).reduce((acc, curr) => {
      acc[curr.id] = curr
      return acc
    }, {})
  )

export const getEducation = (id: string) => localMaps.educationIdToEducation[id]

const initGradeScaleIdToGradeIdsToGrades = async () =>
  setRedisJSON(
    localMapToRedisKey.gradeScaleIdToGradeIdsToGrades,
    (await selectAllFrom('grade_scales')).reduce((res, curr) => {
      res[curr.id] = curr.grades.reduce((res, curr) => {
        const { localId, numericCorrespondence, passed, abbreviation } = curr
        const { fi, en, sv } = abbreviation ?? {}
        const abbr = fi || en || sv || 'Unknown'
        res[localId] ??= {
          value: numericCorrespondence || abbr,
          passed,
        }
        return res
      }, {})
      return res
    }, {})
  )

export const getGrade = (scaleId: string, gradeId: string) => localMaps.gradeScaleIdToGradeIdsToGrades[scaleId][gradeId]

const initOrgToUniOrgId = async () => {
  const organisations = await selectAllFromSnapshots('organisations')
  await setRedisJSON(
    localMapToRedisKey.orgToUniOrgId,
    organisations.reduce((res, curr) => {
      res[curr.id] = curr.university_org_id
      return res
    }, {})
  )
}

export const getUniOrgId = (orgId: string) => localMaps.orgToUniOrgId[orgId]

const initStartYearToSemesters = async () => {
  const semesters = await Semester.findAll()
  const startingYearToSemesterObj = semesters.reduce((acc, { startYear, termIndex, semestercode }) => {
    if (startYear === null || termIndex === null) return acc

    acc[startYear] ??= [semestercode, semestercode]
    acc[startYear][termIndex] = semestercode

    return acc
  }, {})

  // Bind semesters before the first year to semestercode 1
  for (let i = 1900; i < FIRST_SEMESTER_START_YEAR; i++) {
    startingYearToSemesterObj[i] = [
      startingYearToSemesterObj[FIRST_SEMESTER_START_YEAR][0],
      startingYearToSemesterObj[FIRST_SEMESTER_START_YEAR][0],
    ]
  }

  await setRedisJSON(localMapToRedisKey.startYearToSemesters, startingYearToSemesterObj)
}

export const getSemesterCode = (studyYearStartYear: number, termIndex: number) => {
  return localMaps.startYearToSemesters[studyYearStartYear][termIndex]
}

const initCountries = async () =>
  setRedisJSON(
    localMapToRedisKey.countries,
    (await selectAllFrom('countries')).reduce((res, curr) => {
      res[curr.id] ??= curr
      return res
    }, {})
  )

const calculateMapsToRedis = async () =>
  Promise.all([
    initDaysToSemesters(),
    initEducationTypes(),
    initOrganisationIdToCode(),
    initEducationIdToEducation(),
    initGradeScaleIdToGradeIdsToGrades(),
    initOrgToUniOrgId(),
    initStartYearToSemesters(),
    initCountries(),
  ])

export const loadMapsIfNeeded = async () => {
  const now = new Date().getTime()
  if (!loadedAt || now - loadedAt > TIME_LIMIT_BETWEEN_RELOADS) {
    const unlock = await redisLock(SHARED_LOCK, 1000 * 60 * 3)
    const isInitialized = await redisClient.get(REDIS_INITIALIZED)
    if (!isInitialized) {
      await calculateMapsToRedis()
      // Expire the key after 1800 seconds (30 minutes)
      await redisClient.set(REDIS_INITIALIZED, 'true', { EX: 1800 })
    }
    await unlock()
    await loadMapsFromRedis()
    loadedAt = now
  }
}

export const loadMapsOnDemand = async () => {
  // TODO: hotfix for frontend, refactor this to more logical place
  const unlock = await redisLock(SHARED_LOCK, 1000 * 60 * 3)
  await calculateMapsToRedis()
  await redisClient.set(REDIS_INITIALIZED, 'true', { EX: 1800 })
  await unlock()
  await loadMapsFromRedis()
  loadedAt = new Date().getTime()
}

/** Equivalent to `redis-cli flushall`. Drops _everything_. */
export const nukeRedis = async () => {
  const unlock = await redisLock(SHARED_LOCK, 1000 * 60 * 3)
  await redisClient.flushAll()
  await unlock()
}

export const getCountry = (countryId: string) => localMaps.countries[countryId]

export const educationTypeToExtentcode: Record<string, number | null> = {
  'urn:code:education-type:degree-education:bachelors-degree': 1,
  'urn:code:education-type:degree-education:masters-degree': 2,
  'urn:code:education-type:degree-education:lic': 3,
  'urn:code:education-type:degree-education:doctor': 4,
  'urn:code:education-type:degree-education:bachelors-and-masters-degree': 5,
  'urn:code:education-type:non-degree-education:updating-training': 6,
  'urn:code:education-type:non-degree-education:exchange-studies': 7,
  'urn:code:education-type:non-degree-education:open-university-studies': 9,
  'urn:code:education-type:non-degree-education:separate-studies:separate-teacher-pedagogical-studies': 13,
  'urn:code:education-type:non-degree-education:agreement-studies': 14,
  'urn:code:education-type:non-degree-education:agreement-studies:bilateral-agreement-studies': null, // Parent is 14
  'urn:code:education-type:non-degree-education:agreement-studies:joo-studies': null, // Parent is 14
  'urn:code:education-type:non-degree-education:agreement-studies:studies-for-secondary-school-students': 16,
  'urn:code:education-type:non-degree-education:separate-studies:specialisation-studies': 18,
  'urn:code:education-type:non-degree-education:separate-studies:separate-special-education-teacher-pedagogical-studies': 22,
  'urn:code:education-type:degree-education:specialisation-in-medicine-and-dentistry': 23,
  'urn:code:education-type:degree-education:specialisation-in-veterinary': 23, // This should be perhaps under own extentcode, but both 23's are mapped into same box as credits are computed.
  'urn:code:education-type:non-degree-education:summer-winter-school': 31,
  'urn:code:education-type:non-degree-education:exchange-studies-postgraduate': 34,
  'urn:code:education-type:non-degree-education:separate-studies': 99,
  'urn:code:education-type:non-degree-education:separate-studies:separate-subject-matter-studies': null, // Parent is 99
  'urn:code:education-type:non-degree-education:separate-studies:alumni-studies': null, // Parent is 99
  'urn:code:education-type:non-degree-education:separate-studies:separate-study-advisor-studies': null, // Parent is 99
  'urn:code:education-type:non-degree-education:separate-studies:separate-personal-studies': null, // Parent is 99
  'urn:code:education-type:non-degree-education:separate-studies:adult-educator-pedagogical-studies': null, // Parent is 99
}

export const getCreditTypeCodeFromAttainment = (attainment, passed: boolean) => {
  const { primary, state } = attainment
  if (!passed || state === 'FAILED') return CREDIT_TYPE_CODES.FAILED
  if (!primary) return CREDIT_TYPE_CODES.IMPROVED
  if (state === 'ATTAINED') return CREDIT_TYPE_CODES.PASSED
  return CREDIT_TYPE_CODES.APPROVED
}

const creditTypeIdToCreditType = {
  4: {
    credittypecode: CREDIT_TYPE_CODES.PASSED,
    name: { en: 'Completed', fi: 'Suoritettu', sv: 'Genomförd' },
  },
  7: {
    credittypecode: CREDIT_TYPE_CODES.IMPROVED,
    name: { en: 'Improved (grade)', fi: 'Korotettu', sv: 'Höjd' },
  },
  9: {
    credittypecode: CREDIT_TYPE_CODES.APPROVED,
    name: { en: 'Transferred', fi: 'Hyväksiluettu', sv: 'Tillgodoräknad' },
  },
  10: {
    credittypecode: CREDIT_TYPE_CODES.FAILED,
    name: { en: 'Failed', fi: 'Hylätty', sv: 'Underkänd' },
  },
}

export const creditTypeIdsToCreditTypes = (ids: number[]) => ids.map(id => creditTypeIdToCreditType[id])
