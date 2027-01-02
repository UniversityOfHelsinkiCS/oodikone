import { Course } from './course'
import { CourseProvider } from './courseProvider'
import { CourseType } from './courseType'
import { Credit } from './credit'
import { CreditTeacher } from './creditTeacher'
import { CreditType } from './creditType'
import { CurriculumPeriod } from './curriculumPeriod'
import { Enrollment } from './enrollment'
import { Organization } from './organization'
import { ProgrammeModule } from './programmeModule'
import { ProgrammeModuleChild } from './programmeModuleChild'
import { Semester } from './semester'
import { SISStudyRight } from './SISStudyRight'
import { SISStudyRightElement } from './SISStudyRightElement'
import { Student } from './student'
import { Studyplan } from './studyplan'
import { StudyplanCourse } from './studyplanCourse'
import { StudyrightExtent } from './studyrightExtent'
import { Teacher } from './teacher'

const CREDIT_TYPE_CODES = {
  PASSED: 4,
  IMPROVED: 7,
  APPROVED: 9,
  FAILED: 10,
} as const

Credit.notUnnecessary = ({ credits }) => credits !== null && credits > 0 && credits <= 12
Credit.passed = ({ credittypecode }) =>
  credittypecode === CREDIT_TYPE_CODES.PASSED || credittypecode === CREDIT_TYPE_CODES.APPROVED
Credit.failed = ({ credittypecode }) => credittypecode === CREDIT_TYPE_CODES.FAILED
Credit.improved = ({ credittypecode }) => credittypecode === CREDIT_TYPE_CODES.IMPROVED

export const models = [
  Course,
  CourseProvider,
  CourseType,
  Credit,
  CreditTeacher,
  CreditType,
  CurriculumPeriod,
  Enrollment,
  Organization,
  ProgrammeModule,
  ProgrammeModuleChild,
  Semester,
  SISStudyRight,
  SISStudyRightElement,
  Student,
  Studyplan,
  StudyplanCourse,
  StudyrightExtent,
  Teacher,
]

export {
  Course,
  CourseProvider,
  Credit,
  CreditTeacher,
  CreditType,
  CourseType,
  CREDIT_TYPE_CODES,
  CurriculumPeriod,
  Enrollment,
  Organization,
  ProgrammeModule,
  ProgrammeModuleChild,
  Semester,
  SISStudyRight,
  SISStudyRightElement,
  Student,
  Studyplan,
  StudyplanCourse,
  StudyrightExtent,
  Teacher,
}
