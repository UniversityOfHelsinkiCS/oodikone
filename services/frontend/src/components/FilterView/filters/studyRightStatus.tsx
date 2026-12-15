import { filterToolTips } from '@/common/InfoToolTips'
import { FilterRadio } from '@/components/FilterView/filters/common/FilterRadio'
import { createFilter, FilterTrayProps } from '@/components/FilterView/filters/createFilter'
import { DegreeProgrammeType, EnrollmentType } from '@oodikone/shared/types'

type Options = any
type Args = any
type Precompute = any

const StudyRightStatusFilterCard = ({ args, options, onOptionsChange }: FilterTrayProps<Options, Args, Precompute>) => {
  const { combinedProgrammeCode, showBachelorAndMaster } = args
  const { activeProgramme, activeCombinedProgramme } = options

  const toggle = (buttonValue, isCombinedProgramme: boolean) =>
    onOptionsChange(
      isCombinedProgramme
        ? {
            activeProgramme: null,
            activeCombinedProgramme: activeCombinedProgramme === buttonValue ? null : buttonValue,
          }
        : {
            activeProgramme: activeProgramme === buttonValue ? null : buttonValue,
            activeCombinedProgramme: null,
          }
    )
  const restOfTitle = showBachelorAndMaster ? 'Bachelor study right' : 'study right'
  const typeOfCombined = combinedProgrammeCode === 'MH90_001' ? 'Licentiate' : 'Master'

  const modeObject = showBachelorAndMaster
    ? {
        All: () => toggle(null, false),
        [`Active ${restOfTitle}`]: () => toggle(true, false),
        [`Passive ${restOfTitle}`]: () => toggle(false, false),
        [`Active ${typeOfCombined} study right`]: () => toggle(true, true),
        [`Passive ${typeOfCombined} study right`]: () => toggle(false, true),
      }
    : {
        All: () => toggle(null, false),
        [`Active ${restOfTitle}`]: () => toggle(true, false),
        [`Passive ${restOfTitle}`]: () => toggle(false, false),
      }

  const getSelectedMode = () => {
    if (activeCombinedProgramme !== null) {
      return `${activeCombinedProgramme ? 'Active' : 'Passive'} ${typeOfCombined} study right`
    }
    if (activeProgramme !== null) return `${activeProgramme ? 'Active' : 'Passive'} ${restOfTitle}`
    return 'All'
  }

  const modeOptions = Object.keys(modeObject).map(key => ({
    key,
    text: key,
    value: key,
  }))

  return (
    <FilterRadio
      controlledValue={getSelectedMode()}
      defaultValue={modeOptions.at(0)?.value ?? ''}
      filterKey="studyRightStatusFilter"
      onChange={({ target }) => modeObject[target.value]()}
      options={modeOptions}
    />
  )
}

export const studyRightStatusFilter = createFilter<Options, Args, Precompute>({
  key: 'studyRightStatusFilter',

  title: 'Study right status',

  info: filterToolTips.studyRightStatus,

  defaultOptions: {
    activeProgramme: null,
    activeCombinedProgramme: null,
  },

  isActive: ({ activeProgramme, activeCombinedProgramme }) =>
    activeProgramme !== null || activeCombinedProgramme !== null,

  filter: (student, { args, options }) => {
    const { activeProgramme, activeCombinedProgramme } = options
    const { code, currentSemester, showBachelorAndMaster } = args
    if (!currentSemester) return true

    const studyRight = student.studyRights.find(({ studyRightElements }) =>
      studyRightElements.some(element => element.code === code)
    )
    if (!studyRight) return false

    const currentSemesterCode = currentSemester.semestercode
    const enrollment = studyRight.semesterEnrollments?.find(enrollment => enrollment.semester === currentSemesterCode)
    const isActiveStudyRight = [EnrollmentType.PRESENT, EnrollmentType.ABSENT].includes(
      enrollment?.type ?? EnrollmentType.PASSIVE
    )

    if (!showBachelorAndMaster) {
      if (studyRight.studyRightElements.some(element => element.code === code && element.graduated)) return false

      return activeProgramme === isActiveStudyRight
    } else {
      const hasBachelorsProgramme = studyRight.studyRightElements.some(
        element => element.degreeProgrammeType === DegreeProgrammeType.BACHELOR
      )
      const graduatedBachelor = studyRight.studyRightElements.some(
        element => element.degreeProgrammeType === DegreeProgrammeType.BACHELOR && element.graduated
      )
      const graduatedMaster = studyRight.studyRightElements.some(
        element => element.degreeProgrammeType === DegreeProgrammeType.MASTER && element.graduated
      )

      if (activeProgramme !== null) {
        if (!hasBachelorsProgramme || graduatedBachelor) return false
        return activeProgramme === isActiveStudyRight
      }

      if (activeCombinedProgramme !== null) {
        if ((hasBachelorsProgramme && !graduatedBachelor) || graduatedMaster) return false
        return activeCombinedProgramme === isActiveStudyRight
      }
    }
    return false
  },

  render: StudyRightStatusFilterCard,
})
