import { courseStatisticsToolTips } from '@/common/InfoToolTips/courseStatistics'
import { facultyToolTips } from '@/common/InfoToolTips/faculty'
import { ExpandingInfoBox } from '@/components/InfoBox/ExpandingInfoBox'

export const HiddenText = () => <ExpandingInfoBox content="Hidden text" cypress="test" />

export const SomeText = () => <ExpandingInfoBox content="Some text" cypress="test" />

export const MarkdownAndHtml = () => (
  <ExpandingInfoBox content={'**Bold title**\n\n- first\n- second\n\n<b>raw</b>'} cypress="test" />
)

export const Themed = () => (
  <ExpandingInfoBox content={theme => `Primary colour is ${theme.palette.primary.main}`} cypress="themed" />
)

export const StudentsOfTheFaculty = () => (
  <ExpandingInfoBox
    content={facultyToolTips.basicInformationTab.studentsOfTheFaculty}
    cypress="students-of-the-faculty"
  />
)

export const GraduatedOfTheFaculty = () => (
  <ExpandingInfoBox
    content={facultyToolTips.basicInformationTab.graduatedOfTheFaculty}
    cypress="graduated-of-the-faculty"
  />
)

export const ThesisWritersOfTheFaculty = () => (
  <ExpandingInfoBox
    content={facultyToolTips.basicInformationTab.thesisWritersOfTheFaculty}
    cypress="thesis-writers-of-the-faculty"
  />
)

export const CreditsProducedByTheFaculty = () => (
  <ExpandingInfoBox
    content={facultyToolTips.basicInformationTab.creditsProducedByTheFaculty}
    cypress="credits-produced-by-the-faculty"
  />
)

export const FacultyProgress = () => (
  <ExpandingInfoBox content={facultyToolTips.common.studentProgressUniversity} cypress="faculty-progress" />
)

export const StudentStatistics = () => (
  <ExpandingInfoBox content={courseStatisticsToolTips.tables.STUDENTS.fi} cypress="StudentStatistics" />
)

export const AttemptStatistics = () => (
  <ExpandingInfoBox content={courseStatisticsToolTips.tables.ATTEMPTS.fi} cypress="AttemptStatistics" />
)
