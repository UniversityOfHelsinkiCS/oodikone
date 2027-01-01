import { SISStudyRight } from '@oodikone/shared/models'
import { EnrollmentType, ExtentCode } from '@oodikone/shared/types'
import { CreditStats } from '@oodikone/shared/types/studyProgramme'
import { programmeCodeToProviderCode } from '@oodikone/shared/util'
import { getCreditStats, setCreditStats } from './analyticsService'
import { getCourseIdsOfProvider, getOrganizationIds as getOrganizationsOfProvider } from './providers'
import { getCreditsForProvider, getTransferredCredits } from './studyProgramme/creditGetters'
import { getStudentHetuStateMap } from './studyProgramme/studentGetters'
import { defineYear } from './studyProgramme/studyProgrammeHelpers'
import { getSISStudyRightsOfStudents } from './studyProgramme/studyRightFinders'

const assertUnreachable = (_x: never) => {
  throw new Error("Didn't expect to get here")
}

const basicDegreeExtentCodes = [ExtentCode.BACHELOR, ExtentCode.MASTER, ExtentCode.BACHELOR_AND_MASTER]

/**
  Rapo-kategoriat 9.2.2024, joiden perusteella tämä koodi on tehty. Numerot täsmäävät vain 2022 alkaen, koska Sisu/Oodi ero.

  'basic'
  Perustutkinto-opiskelijat: niiden opiskelijoiden opintopisteet, joilla on oikeus suorittaa alempi tai
  ylempi korkeakoulututkinto.

  'incoming-exchange'
  Saapuvat vaihto-opiskelijat: opintosuoritukset, jotka ovat saapuvan kansainvälisen opiskelijan suorittamia.
  Sisältää kaikki vaihto-opiskelijan opiskeluoikeuden aikana syntyneet opintopisteet.

  'agreement'
  Korkeakoulujen väliset yhteistyöopinnot: opintosuoritukset, jotka on tehty korkeakoulujen väliseen
  yhteistyösopimukseen perustuvalla opiskeluoikeudella.

  'open-uni'
  Avoimen opiskeluoikeus, ei tutkinto-opiskelija: opintosuoritukset, joiden suorituksen luokittelu on
  "avoimena yliopisto-opintona suoritettu" ja opiskelija ei ole tutkinto-opiskelija tai kansainvälinen vaihto-opiskelija.

  'separate'
  Erillisoikeus: opintosuoritukset, joiden suorituksen luokittelu on "erillisellä opiskeluoikeudella" tai
  "opettajankoulutuksen erillisellä opiskeluikeudella" suoritettu. Ei sisällä kansainvälisten vaihto-opiskelijoiden suorituksia.

  'transferred'
  Ulkomailta hyväksiluetut opintopisteet: ulkomailta hyväksilutetut opintopisteet.
  Muut hyväksiluetut opintopisteet: kotimaassa suoritetut, hyväksiluetut opintopisteet.

  Possible ambiguities / mistakes:
  Rapo may use createddate instead of attainment_date to determine if student had active studyright.
  This is probably very rare to cause differences, only one such was found in MH60_001
*/

const getCategory = (hasHetu: boolean, extentCode?: ExtentCode, degreeStudyRightExtentCode?: ExtentCode) => {
  if (degreeStudyRightExtentCode && basicDegreeExtentCodes.includes(degreeStudyRightExtentCode)) {
    return 'basic'
  }
  switch (extentCode) {
    case ExtentCode.OPEN_UNIVERSITY_STUDIES:
      if (hasHetu) {
        return 'open-uni-hetu'
      } else {
        return 'open-uni-no-hetu'
      }
    case ExtentCode.MASTER:
    case ExtentCode.BACHELOR_AND_MASTER:
    case ExtentCode.BACHELOR:
      return 'basic'
    case ExtentCode.NON_DEGREE_STUDIES:
    case ExtentCode.NON_DEGREE_PEGAGOGICAL_STUDIES_FOR_TEACHERS:
    case ExtentCode.NON_DEGREE_PROGRAMME_FOR_SPECIAL_EDUCATION_TEACHERS:
      return 'separate'
    case ExtentCode.EXCHANGE_STUDIES:
    case ExtentCode.EXCHANGE_STUDIES_POSTGRADUATE:
      return 'incoming-exchange'
    case ExtentCode.CONTRACT_TRAINING:
      return 'agreement'
    case ExtentCode.DOCTOR:
    case ExtentCode.LICENTIATE:
    case ExtentCode.CONTINUING_EDUCATION:
    case ExtentCode.SPECIALIST_TRAINING_IN_MEDICINE_AND_DENTISTRY:
    case ExtentCode.STUDIES_FOR_SECONDARY_SCHOOL_STUDENTS:
    case ExtentCode.SUMMER_AND_WINTER_SCHOOL:
    case ExtentCode.SPECIALIZATION_STUDIES:
    case undefined:
      return 'other'
    default:
      return assertUnreachable(extentCode)
  }
}

const getBasicDegreeStudyRight = (
  studyRights:
    | Pick<SISStudyRight, 'id' | 'studentNumber' | 'extentCode' | 'semesterEnrollments' | 'startDate' | 'endDate'>[]
    | undefined,
  date: Date,
  semestercode: number
) =>
  studyRights?.find(studyRight => {
    const rightDates =
      new Date(studyRight.startDate).getTime() <= new Date(date).getTime() &&
      new Date(date).getTime() <= new Date(studyRight.endDate).getTime()
    const enrolledAsPresent = studyRight.semesterEnrollments?.some(
      enrollment => enrollment.semester === semestercode && enrollment.type === EnrollmentType.PRESENT
    )
    return basicDegreeExtentCodes.includes(studyRight.extentCode) && rightDates && enrolledAsPresent
  })

/* Calculates credits produced by provider (programme or faculty) */
export const computeCreditsProduced = async (providerCode: string, isAcademicYear: boolean): Promise<CreditStats> => {
  const since = new Date('2017-01-01')

  const { organizationIds, validityPeriod } = await getOrganizationsOfProvider(providerCode)
  const courseIds = await getCourseIdsOfProvider(organizationIds)
  const credits = await getCreditsForProvider(organizationIds, courseIds, validityPeriod, since)
  const transferredCredits = await getTransferredCredits(organizationIds, validityPeriod, since)

  // This part also adds oikis Vaasa which is provided by a different organization.
  // Unknown if there are other similar cases!
  const vaasaCodes = {
    '200-K001': '200-K0012',
    '200-M001': '200-M0012',
  } as const
  const vaasaProvider =
    programmeCodeToProviderCode(providerCode) in vaasaCodes
      ? vaasaCodes[programmeCodeToProviderCode(providerCode)]
      : null
  if (vaasaProvider) {
    const { organizationIds: vaasaOrganizationIds, validityPeriod: vaasaValidityPeriod } =
      await getOrganizationsOfProvider(vaasaProvider)
    const vaasaCourseIds = await getCourseIdsOfProvider(vaasaOrganizationIds)
    const vaasaCredits = await getCreditsForProvider(vaasaOrganizationIds, vaasaCourseIds, vaasaValidityPeriod, since)
    credits.push(...vaasaCredits)

    const vaasaTransferredCredits = await getTransferredCredits(vaasaOrganizationIds, vaasaValidityPeriod, since)
    transferredCredits.push(...vaasaTransferredCredits)
  }

  const students = [...new Set(credits.map(({ studentNumber }) => studentNumber))]

  const [studyRights, studentToHetuStateMap] = await Promise.all([
    getSISStudyRightsOfStudents(students),
    getStudentHetuStateMap(students),
  ])

  const studyRightIdToStudyRightMap = new Map(studyRights.map(sr => [sr.id, sr]))

  const studentNumberToStudyRightsMap = studyRights.reduce((map, cur) => {
    // Node does not support getOrInsert as of writing :-(
    if (map.has(cur.studentNumber)) {
      map.get(cur.studentNumber)!.push(cur)
    } else {
      map.set(cur.studentNumber, [cur])
    }
    return map
  }, new Map<string, [(typeof studyRights)[number]]>())

  const stats: Record<string, Record<string, number>> = {}

  for (const { attainmentDate, studentNumber, credits: numOfCredits, studyrightId, semestercode } of credits) {
    const studyRightLinkedToAttainment = studyRightIdToStudyRightMap.get(studyrightId)
    const attainmentYear = defineYear(attainmentDate, isAcademicYear)
    const degreeStudyRight = getBasicDegreeStudyRight(
      studentNumberToStudyRightsMap.get(studentNumber),
      attainmentDate,
      semestercode
    )
    const hasHetu = !!studentToHetuStateMap.get(studentNumber)

    if (!studyRightLinkedToAttainment && !degreeStudyRight) {
      continue
    }

    const category = getCategory(hasHetu, studyRightLinkedToAttainment?.extentCode, degreeStudyRight?.extentCode)
    stats[attainmentYear] ??= {}
    stats[attainmentYear][category] ??= 0
    stats[attainmentYear][category] += numOfCredits
  }

  transferredCredits.forEach(({ createdate, credits }) => {
    const attainmentYear = defineYear(createdate, isAcademicYear)
    stats[attainmentYear] ??= {}
    stats[attainmentYear].transferred ??= 0
    stats[attainmentYear].transferred += credits
  })

  return { stats, id: providerCode }
}

export const getCreditsProduced = async (providerCode: string, isAcademicYear: boolean, specialIncluded = true) => {
  const data = await getCreditStats(providerCode, isAcademicYear, specialIncluded)
  if (data) {
    return data
  }
  const newData = await computeCreditsProduced(providerCode, isAcademicYear)
  await setCreditStats(newData, isAcademicYear, specialIncluded)
  return newData
}
