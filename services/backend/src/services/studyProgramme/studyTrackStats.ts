import dayjs from 'dayjs'
import { Credit, SISStudyRight, SISStudyRightElement } from '@oodikone/shared/models'
import {
  GraduationTimes,
  StudyTrackStats,
  GenderCode,
  EnrollmentType,
  ExtentCode,
  SemesterEnrollment,
} from '@oodikone/shared/types'
import { createLocaleComparator, keysOf } from '../../util'
import { now } from '../../util/clock'
import { countTimeCategories, GraduationTarget } from '../graduationHelpers'
import { isCloseToGraduation } from '../populations/closeToGraduationCriteria'
import { getSemestersAndYears } from '../semesters'
import { getDateOfFirstSemesterPresent } from './studyProgrammeBasics'
import { calculateDurationOfStudies, shouldIncludeComboStats } from './studyProgrammeGraduations'
import {
  computePercentiles,
  defineYear,
  getAverage,
  getCreditCount,
  getGoal,
  getMedian,
  getMonthlyCredits,
  getPercentage,
  getStartDate,
  getStudyRightElementsWithPhase,
  getYearlyMonthlyCreditsObj,
  getYearsArray,
  getYearsObject,
  hasTransferredFromOrToProgramme,
  tableTitles,
} from './studyProgrammeHelpers'
import { getStudyTracksForProgramme } from './studyRightFinders'

const getGraduationTimeStats = async (
  studyProgramme: string,
  graduationTimes: Record<string, Record<string, number[]>>,
  graduationTimesCombo: Record<string, Record<string, number[]>>,
  mainStatsByTrack: ReturnType<typeof combineStats>['mainStatsByTrack'],
  years: string[],
  combinedProgramme?: string
) => {
  const goal = await getGoal(combinedProgramme ?? studyProgramme)
  const finalGraduationTimes = { goals: { basic: goal, combo: goal + GraduationTarget.THREE_YEARS } } as GraduationTimes

  const calculateGraduationTimes = (
    graduationTimes: Record<string, Record<string, number[]>>,
    type: 'basic' | 'combo'
  ) => {
    for (const programmeOrTrack of Object.keys(graduationTimes)) {
      const stats = graduationTimes[programmeOrTrack]
      finalGraduationTimes[programmeOrTrack] ??= { medians: { basic: [], combo: [] } }
      for (const year of years) {
        const oneYearStats: number[] | undefined = stats[year]
        const classSize = mainStatsByTrack[combinedProgramme ? studyProgramme : programmeOrTrack].find(
          stats => stats[0] === year
        )?.[1] // This will always be a number, the type is from poor typing

        const final = {
          amount: oneYearStats?.length ?? 0,
          classSize: Number(classSize),
          name: year,
          statistics: countTimeCategories(oneYearStats, finalGraduationTimes.goals[type]),
          median: getMedian(oneYearStats),
          average: getAverage(oneYearStats),
          times: [...(oneYearStats ?? [])],
        }
        finalGraduationTimes[programmeOrTrack].medians[type].push(final)
      }
      finalGraduationTimes[programmeOrTrack].medians[type].sort(createLocaleComparator('name', true))
    }
  }

  calculateGraduationTimes(graduationTimes, 'basic')
  calculateGraduationTimes(graduationTimesCombo, 'combo')

  return finalGraduationTimes
}

const getEmptyYear = () => ({
  all: 0,
  started: 0,
  present: 0,
  absent: 0,
  passive: 0,
  cancelled: 0,
  graduated: 0,
  graduatedCombinedProgramme: 0,
  attainmentWithinYear: 0,
  closeToGraduation: 0,
  male: 0,
  female: 0,
  otherUnknown: 0,
  finnish: 0,
  otherCountries: 0,
  otherCountriesCounts: {} as Record<string, number>,
})

type YearlyData = Record<string, ReturnType<typeof getEmptyYear>>

type StudyRightWithSemesterEnrollments = SISStudyRight & {
  semesterEnrollments: SemesterEnrollment[]
}

type ProgressCounts = {
  creditCounts: Record<string, number[]>
  creditCountsByTrack: Record<string, Record<string, number[]>>
  graduatedCount: Record<string, number>
  graduatedCountByTrack: Record<string, Record<string, number>>
}

export const getEmptyProgressCounts = (years: string[]): ProgressCounts => ({
  creditCounts: getYearsObject({ years, emptyArrays: true }),
  creditCountsByTrack: {},
  graduatedCount: getYearsObject({ years }),
  graduatedCountByTrack: {},
})

/* Stats for "Progress of students of the degree programme by starting year" */
/* Bachelor + master students are counted by their start year in bachelor's studies, others by their start year in
   the programme. Graduated students are counted separately, credits are counted only for those who have not graduated */
export const updateProgressCounts = ({
  progressCounts,
  comboProgressCounts,
  countAsBachelorMaster,
  credits,
  hasGraduated,
  startYear,
  startedInProgramme,
  bachelorsStartYear,
  startedInBachelor,
  studyTrack,
  years,
}: {
  progressCounts: ProgressCounts
  comboProgressCounts: ProgressCounts
  countAsBachelorMaster: boolean
  credits: Credit[]
  hasGraduated: boolean
  startYear: string
  startedInProgramme: Date
  bachelorsStartYear: string
  startedInBachelor: Date
  studyTrack: string | undefined
  years: string[]
}) => {
  const counts = countAsBachelorMaster ? comboProgressCounts : progressCounts
  const year = countAsBachelorMaster ? bachelorsStartYear : startYear

  if (studyTrack) {
    counts.creditCountsByTrack[studyTrack] ??= getYearsObject({ years, emptyArrays: true })
    counts.graduatedCountByTrack[studyTrack] ??= getYearsObject({ years })
  }

  if (hasGraduated) {
    counts.graduatedCount[year] += 1
    if (studyTrack) counts.graduatedCountByTrack[studyTrack][year] += 1
    return
  }

  const creditCount = getCreditCount(credits, countAsBachelorMaster ? startedInBachelor : startedInProgramme)
  counts.creditCounts[year].push(creditCount)
  if (studyTrack) counts.creditCountsByTrack[studyTrack][year].push(creditCount)
}

export const combineStats = (
  years: string[],
  yearlyStats: Record<string, YearlyData>,
  studyProgramme: string,
  combinedProgramme?: string
) => {
  type MainStats = Record<string, Array<Array<string | number>>>
  const mainStatsByYear: MainStats = getYearsObject({ years, emptyArrays: true })
  const mainStatsByTrack: MainStats = {}
  const otherCountriesCount: Record<string, Record<string, Record<string, number>>> = {}

  for (const year of years) {
    for (const programmeOrStudyTrack of Object.keys(yearlyStats[year] ?? { [studyProgramme]: {} })) {
      const yearStats = yearlyStats[year]?.[programmeOrStudyTrack] ?? getEmptyYear()

      mainStatsByYear[year] ??= []
      mainStatsByTrack[programmeOrStudyTrack] ??= []

      const yearArray = [
        yearStats.all,
        yearStats.started,
        getPercentage(yearStats.started, yearStats.all),
        yearStats.present,
        getPercentage(yearStats.present, yearStats.all),
        yearStats.absent,
        getPercentage(yearStats.absent, yearStats.all),
        yearStats.passive,
        getPercentage(yearStats.passive, yearStats.all),
        yearStats.graduated,
        getPercentage(yearStats.graduated, yearStats.all),
        yearStats.cancelled,
        getPercentage(yearStats.cancelled, yearStats.all),
        yearStats.attainmentWithinYear,
        getPercentage(yearStats.attainmentWithinYear, yearStats.all),
        yearStats.closeToGraduation,
        getPercentage(yearStats.closeToGraduation, yearStats.all),
        yearStats.male,
        getPercentage(yearStats.male, yearStats.all),
        yearStats.female,
        getPercentage(yearStats.female, yearStats.all),
        yearStats.otherUnknown,
        getPercentage(yearStats.otherUnknown, yearStats.all),
        yearStats.finnish,
        getPercentage(yearStats.finnish, yearStats.all),
        yearStats.otherCountries,
        getPercentage(yearStats.otherCountries, yearStats.all),
      ]
      if (combinedProgramme) {
        yearArray.splice(
          11,
          0,
          yearStats.graduatedCombinedProgramme,
          getPercentage(yearStats.graduatedCombinedProgramme, yearStats.all)
        )
      }
      mainStatsByYear[year].push([
        programmeOrStudyTrack === studyProgramme ? year : programmeOrStudyTrack,
        ...yearArray,
      ])
      mainStatsByTrack[programmeOrStudyTrack].push([year, ...yearArray])
      if (Object.keys(yearStats.otherCountriesCounts).length > 0) {
        otherCountriesCount[programmeOrStudyTrack] ??= {}
        otherCountriesCount[programmeOrStudyTrack][year] = yearStats.otherCountriesCounts
      }
    }
  }

  return { mainStatsByYear, mainStatsByTrack, otherCountriesCount }
}

const getMainStatsByTrackAndYear = async (
  years: string[],
  studyProgramme: string,
  includeAllSpecials: boolean,
  doCombo: boolean,
  studyRightsOfProgramme: Array<SISStudyRight>,
  combinedProgramme?: string
) => {
  const yearlyStats: Record<string, YearlyData> = {}

  const { semesters } = await getSemestersAndYears()
  const { semestercode: currentSemester } = Object.values(semesters).find(semester => semester.enddate >= now())!

  const yearAgo = dayjs(now()).subtract(1, 'year')

  const graduationTimes: Record<string, Record<string, number[]>> = {}
  const graduationTimesCombo: Record<string, Record<string, number[]>> = {}
  const graduationTimesCombinedProgrammeCombo: Record<string, Record<string, number[]>> = {}

  const updateCounts = (
    year: string,
    programmeOrStudyTrack: string,
    studyRight: StudyRightWithSemesterEnrollments,
    hasTransferredToProgramme: boolean,
    startedInProgramme: Date,
    studyRightElement: SISStudyRightElement
  ) => {
    yearlyStats[year] ??= {}
    yearlyStats[year][programmeOrStudyTrack] ??= getEmptyYear()
    yearlyStats[year][programmeOrStudyTrack].all += 1

    /* Started studying col */
    if (!hasTransferredToProgramme) {
      const firstPresentAt = getDateOfFirstSemesterPresent(
        studyRight.semesterEnrollments,
        semesters,
        currentSemester,
        startedInProgramme
      )
      if (firstPresentAt) {
        if (year === defineYear(firstPresentAt, true)) {
          yearlyStats[year][programmeOrStudyTrack].started += 1
        }
      }
    }

    /* Current status cols */
    const hasGraduated = studyRightElement.graduated
    const hasGraduatedFromCombinedProgramme = combinedProgramme
      ? (studyRight.studyRightElements.find(element => element.code === combinedProgramme)?.graduated ?? false)
      : false

    if (hasGraduated) {
      yearlyStats[year][programmeOrStudyTrack].graduated += 1
    }

    if (hasGraduatedFromCombinedProgramme) {
      yearlyStats[year][programmeOrStudyTrack].graduatedCombinedProgramme += 1
    } else if (combinedProgramme || !hasGraduated) {
      const currentSemesterStatus = studyRight.semesterEnrollments?.find(
        enrollment => enrollment.semester === currentSemester
      )?.type
      if (currentSemesterStatus === EnrollmentType.PRESENT) {
        yearlyStats[year][programmeOrStudyTrack].present += 1
      } else if (currentSemesterStatus === EnrollmentType.ABSENT) {
        yearlyStats[year][programmeOrStudyTrack].absent += 1
      } else {
        yearlyStats[year][programmeOrStudyTrack].passive += 1
      }
    }

    if (studyRight.cancelled) {
      yearlyStats[year][programmeOrStudyTrack].cancelled += 1
    }

    const latestAttainmentWithinYearAndInHops = dayjs(
      studyRight.student.credits
        .filter(credit => studyRight.studyPlans.some(sp => sp.included_courses.includes(credit.course_id)))
        .reduce((latest, { attainment_date }) => {
          return attainment_date > latest ? attainment_date : latest
        }, new Date('1900-01-01'))
    ).isSameOrAfter(yearAgo)

    if (latestAttainmentWithinYearAndInHops) {
      yearlyStats[year][programmeOrStudyTrack].attainmentWithinYear++
    }

    if (isCloseToGraduation({ studyRight, studyRightElement })) {
      yearlyStats[year][programmeOrStudyTrack].closeToGraduation += 1
    }

    /* Gender cols */
    if (studyRight.student.gender_code === GenderCode.MALE) {
      yearlyStats[year][programmeOrStudyTrack].male += 1
    } else if (studyRight.student.gender_code === GenderCode.FEMALE) {
      yearlyStats[year][programmeOrStudyTrack].female += 1
    } else {
      yearlyStats[year][programmeOrStudyTrack].otherUnknown += 1
    }

    /* Citizenship cols */
    const studentCitizenships = studyRight.student.citizenships

    for (const citizenship of studentCitizenships) {
      const country = citizenship.en
      if (!country) {
        continue
      }
      if (country === 'Finland') {
        yearlyStats[year][programmeOrStudyTrack].finnish += 1
      } else {
        yearlyStats[year][programmeOrStudyTrack].otherCountries += 1
        yearlyStats[year][programmeOrStudyTrack].otherCountriesCounts[country] ??= 0
        yearlyStats[year][programmeOrStudyTrack].otherCountriesCounts[country] += 1
      }
    }

    /* Graduation statistics */
    if (!hasGraduated) return
    const countAsBachelorMaster = doCombo && studyRight.extentCode === ExtentCode.BACHELOR_AND_MASTER
    const [firstStudyRightElementWithSamePhase] = getStudyRightElementsWithPhase(studyRight, studyRightElement.phase)

    const startDate = countAsBachelorMaster
      ? getStudyRightElementsWithPhase(studyRight, 1)[0]?.startDate
      : firstStudyRightElementWithSamePhase.startDate
    if (!startDate) return

    const graduationDate = studyRightElement.endDate

    const duration = calculateDurationOfStudies(
      startDate,
      graduationDate,
      studyRight.semesterEnrollments,
      semesters,
      studyRight.transferInfo
    )

    if (countAsBachelorMaster) {
      graduationTimesCombo[programmeOrStudyTrack] ??= getYearsObject({
        years: years.filter(year => year !== 'Total'),
        emptyArrays: true,
      })
      const startYearInBachelor = defineYear(startDate, true)
      graduationTimesCombo[programmeOrStudyTrack][startYearInBachelor]?.push(duration)
    } else {
      graduationTimes[programmeOrStudyTrack] ??= getYearsObject({
        years: years.filter(year => year !== 'Total'),
        emptyArrays: true,
      })
      graduationTimes[programmeOrStudyTrack][year].push(duration)
    }

    if (!hasGraduatedFromCombinedProgramme) return
    const bachelorStartDate = getStudyRightElementsWithPhase(studyRight, 1)[0]?.startDate
    if (!bachelorStartDate) return
    graduationTimesCombinedProgrammeCombo[combinedProgramme!] ??= getYearsObject({
      years: years.filter(year => year !== 'Total'),
      emptyArrays: true,
    })
    const startYearInNewBachelorProgramme = defineYear(studyRightElement.startDate, true)
    const combinedDuration = calculateDurationOfStudies(
      bachelorStartDate,
      studyRight.studyRightElements.find(element => element.code === combinedProgramme)!.endDate,
      studyRight.semesterEnrollments,
      semesters,
      studyRight.transferInfo
    )
    graduationTimesCombinedProgrammeCombo[combinedProgramme!][startYearInNewBachelorProgramme]?.push(combinedDuration)
  }

  const yearsWithoutTotal = years.filter(year => year !== 'Total')
  const progressCounts = getEmptyProgressCounts(yearsWithoutTotal)
  const comboProgressCounts = getEmptyProgressCounts(doCombo ? yearsWithoutTotal : [])

  const monthlyCreditsByStartingYear = getYearlyMonthlyCreditsObj()
  const monthlyCreditsByStartingYearByTrack: Record<string, ReturnType<typeof getYearlyMonthlyCreditsObj>> = {}
  const monthlyCreditsByStartingYearCombo = getYearlyMonthlyCreditsObj()
  const monthlyCreditsByStartingYearComboByTrack: Record<string, ReturnType<typeof getYearlyMonthlyCreditsObj>> = {}

  for (const studyRight of studyRightsOfProgramme) {
    if (!studyRight.semesterEnrollments || !studyRight.student) continue

    const studyRightElement = studyRight.studyRightElements.find(element => element.code === studyProgramme)
    if (!studyRightElement) continue

    const [hasTransferredFromProgramme, hasTransferredToProgramme] = hasTransferredFromOrToProgramme(
      studyRight,
      studyRightElement
    )

    if (!includeAllSpecials && (hasTransferredToProgramme || hasTransferredFromProgramme)) continue

    const startedInProgramme = new Date(studyRightElement.startDate)
    const startYear = defineYear(startedInProgramme, true)

    if (!years.includes(startYear)) continue

    const startedInBachelor = getStudyRightElementsWithPhase(studyRight, 1)[0]?.startDate
    const bachelorsStartYear = defineYear(startedInBachelor, true)

    /* Stats for "Students of the degree programme by starting year" */
    updateCounts(
      startYear,
      studyProgramme,
      studyRight as StudyRightWithSemesterEnrollments,
      hasTransferredToProgramme,
      startedInProgramme,
      studyRightElement
    )

    const studyTrack = studyRightElement.studyTrack?.code
    if (studyTrack) {
      updateCounts(
        startYear,
        studyTrack,
        studyRight as StudyRightWithSemesterEnrollments,
        hasTransferredToProgramme,
        startedInProgramme,
        studyRightElement
      )
    }

    /* Stats for "Monthly credit accumulation of the students by starting year" */
    /* DILEMMA: if viewing a master's programme, students with bs+ms study right, but bs start date before 2017-2018
       do not belong in any category. Other option would be to show bs+ms based on their start date in master's studies,
       but then we would have (worst case) 50-60 years of bachelors studies in prior to show for some old study rights.
       */
    if (doCombo && !years.includes(bachelorsStartYear)) continue

    const countAsBachelorMaster = doCombo && studyRight.extentCode === ExtentCode.BACHELOR_AND_MASTER

    if (countAsBachelorMaster) {
      const bscStartYear = Number(bachelorsStartYear.slice(0, 4))

      getMonthlyCredits(
        studyRight.student.credits,
        startedInBachelor,
        bscStartYear,
        monthlyCreditsByStartingYearCombo[bscStartYear]
      )
      if (studyTrack) {
        monthlyCreditsByStartingYearComboByTrack[studyTrack] ??= getYearlyMonthlyCreditsObj()
        getMonthlyCredits(
          studyRight.student.credits,
          startedInBachelor,
          bscStartYear,
          monthlyCreditsByStartingYearComboByTrack[studyTrack][bscStartYear]
        )
      }
    } else {
      const academicStartYear = Number(startYear.slice(0, 4))

      getMonthlyCredits(
        studyRight.student.credits,
        startedInProgramme,
        academicStartYear,
        monthlyCreditsByStartingYear[academicStartYear]
      )
      if (studyTrack) {
        monthlyCreditsByStartingYearByTrack[studyTrack] ??= getYearlyMonthlyCreditsObj()
        getMonthlyCredits(
          studyRight.student.credits,
          startedInProgramme,
          academicStartYear,
          monthlyCreditsByStartingYearByTrack[studyTrack][academicStartYear]
        )
      }
    }

    /* Stats for "Progress of students of the degree programme by starting year" */
    /* the DILEMMA from above also applies */
    updateProgressCounts({
      progressCounts,
      comboProgressCounts,
      countAsBachelorMaster,
      credits: studyRight.student.credits,
      hasGraduated: studyRightElement.graduated,
      startYear,
      startedInProgramme,
      bachelorsStartYear,
      startedInBachelor,
      studyTrack,
      years: yearsWithoutTotal,
    })
  }

  for (const year of Object.keys(yearlyStats)) {
    if (year === 'Total') continue
    for (const track of Object.keys(yearlyStats[year])) {
      yearlyStats.Total ??= {}
      yearlyStats.Total[track] ??= getEmptyYear()

      for (const field of keysOf(yearlyStats[year][track])) {
        if (field !== 'otherCountriesCounts') {
          yearlyStats.Total[track][field] += yearlyStats[year][track][field]
          continue
        }
        for (const country of Object.keys(yearlyStats[year][track].otherCountriesCounts)) {
          yearlyStats.Total[track].otherCountriesCounts[country] ??= 0
          yearlyStats.Total[track].otherCountriesCounts[country] +=
            yearlyStats[year][track].otherCountriesCounts[country]
        }
      }
    }
  }

  const { mainStatsByYear, mainStatsByTrack, otherCountriesCount } = combineStats(
    years,
    yearlyStats,
    studyProgramme,
    combinedProgramme
  )

  const finalGraduationTimes = await getGraduationTimeStats(
    studyProgramme,
    graduationTimes,
    graduationTimesCombo,
    mainStatsByTrack,
    years
  )

  const finalCombinedGraduationTimes = await getGraduationTimeStats(
    studyProgramme,
    {},
    graduationTimesCombinedProgrammeCombo,
    mainStatsByTrack,
    years,
    combinedProgramme
  )

  return {
    monthlyCreditsByStartingYear,
    monthlyCreditsByStartingYearByTrack,
    monthlyCreditsByStartingYearCombo,
    monthlyCreditsByStartingYearComboByTrack,
    mainStatsByYear,
    mainStatsByTrack,
    otherCountriesCount,
    creditCounts: progressCounts.creditCounts,
    creditCountsByTrack: progressCounts.creditCountsByTrack,
    creditCountsCombo: comboProgressCounts.creditCounts,
    creditCountsComboByTrack: comboProgressCounts.creditCountsByTrack,
    graduatedCount: progressCounts.graduatedCount,
    graduatedCountByTrack: progressCounts.graduatedCountByTrack,
    graduatedCountCombo: comboProgressCounts.graduatedCount,
    graduatedCountComboByTrack: comboProgressCounts.graduatedCountByTrack,
    graduationTimes: finalGraduationTimes,
    graduationTimesSecondProg: finalCombinedGraduationTimes,
  }
}

// Combines all the data for the Study tracks and class statistics page in degree programme overview
// At the moment combined programme is thought to have only one track, the programme itself
export const getStudyTrackStatsForStudyProgramme = async ({
  studyProgramme,
  combinedProgramme,
  settings,
  studyRightsOfProgramme,
}: {
  studyProgramme: string
  combinedProgramme?: string
  settings: { specialGroups: boolean }
  studyRightsOfProgramme: SISStudyRight[]
}): Promise<StudyTrackStats> => {
  const years = getYearsArray(getStartDate(true).getFullYear(), true, true)

  const studyTracks = await getStudyTracksForProgramme(studyProgramme)
  const hasStudyTracks = Object.keys(studyTracks).length > 1

  const doCombo = await shouldIncludeComboStats(studyProgramme)
  const stats = await getMainStatsByTrackAndYear(
    years,
    studyProgramme,
    settings.specialGroups,
    doCombo,
    studyRightsOfProgramme,
    combinedProgramme
  )

  const getClassSize = (accumulatedCredits: typeof stats.monthlyCreditsByStartingYear) =>
    Object.fromEntries(
      Object.entries(accumulatedCredits).map(([year, values]) => [year, Object.values(values).at(0)?.length ?? 0])
    )

  const classSizes: StudyTrackStats['classSizes'] = {
    main: getClassSize(stats.monthlyCreditsByStartingYear),
    combo: doCombo ? getClassSize(stats.monthlyCreditsByStartingYearCombo) : undefined,
    byTrack: hasStudyTracks
      ? Object.fromEntries(
          Object.keys(stats.monthlyCreditsByStartingYearByTrack).map(track => [
            track,
            getClassSize(stats.monthlyCreditsByStartingYearByTrack[track]),
          ])
        )
      : undefined,
    comboByTrack:
      doCombo && hasStudyTracks
        ? Object.fromEntries(
            Object.keys(stats.monthlyCreditsByStartingYearComboByTrack).map(track => [
              track,
              getClassSize(stats.monthlyCreditsByStartingYearComboByTrack[track]),
            ])
          )
        : undefined,
  }

  const percentiles: StudyTrackStats['percentiles'] = {
    main: computePercentiles(stats.monthlyCreditsByStartingYear),
    byTrack: hasStudyTracks
      ? Object.fromEntries(
          Object.keys(stats.monthlyCreditsByStartingYearByTrack).map(track => [
            track,
            computePercentiles(stats.monthlyCreditsByStartingYearByTrack[track]),
          ])
        )
      : undefined,
    combo: doCombo ? computePercentiles(stats.monthlyCreditsByStartingYearCombo) : undefined,
    comboByTrack:
      doCombo && hasStudyTracks
        ? Object.fromEntries(
            Object.keys(stats.monthlyCreditsByStartingYearComboByTrack).map(track => [
              track,
              computePercentiles(stats.monthlyCreditsByStartingYearComboByTrack[track]),
            ])
          )
        : undefined,
  }

  const graduatedTitles = combinedProgramme
    ? combinedProgramme === 'MH90_001'
      ? tableTitles.studytracksCombined.licentiate
      : tableTitles.studytracksCombined.master
    : tableTitles.studytracksBasic

  return {
    creditCounts: stats.creditCounts,
    creditCountsByTrack: stats.creditCountsByTrack,
    creditCountsCombo: stats.creditCountsCombo,
    creditCountsComboByTrack: stats.creditCountsComboByTrack,
    percentiles,
    classSizes,
    doCombo,
    graduatedCount: stats.graduatedCount,
    graduatedCountByTrack: stats.graduatedCountByTrack,
    graduatedCountCombo: stats.graduatedCountCombo,
    graduatedCountComboByTrack: stats.graduatedCountComboByTrack,
    graduationTimes: stats.graduationTimes,
    graduationTimesSecondProg: stats.graduationTimesSecondProg,
    id: combinedProgramme ? `${studyProgramme}-${combinedProgramme}` : studyProgramme,
    mainStatsByTrack: stats.mainStatsByTrack,
    mainStatsByYear: stats.mainStatsByYear,
    otherCountriesCount: stats.otherCountriesCount,
    populationTitles: [...tableTitles.studytracksStart, ...graduatedTitles, ...tableTitles.studytracksEnd],
    studyTracks,
    years,
  }
}
