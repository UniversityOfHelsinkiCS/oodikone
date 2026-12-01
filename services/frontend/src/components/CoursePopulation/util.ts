import { SemestersData } from '@/hooks/useSemesters'
import { FormattedStudent } from '@oodikone/shared/types'
import { findCorrectProgramme } from '../PopulationComponents/ProgrammeDist/util'
import { GetTextIn } from '../LanguagePicker/useLanguage'
import dayjs from 'dayjs'
import { isDateInRange } from '@/common'

export const getFromToDates = (
  from: number,
  to: number,
  separate: boolean,
  semesters: SemestersData['semesters'],
  semesterYears: SemestersData['years']
) => {
  const dataValues = separate ? Object.values(semesters) : Object.values(semesterYears)

  const key = separate ? 'semestercode' : 'yearcode'

  const findDateByCode = (code: number) => dataValues.find(item => item[key] === code)

  const start = findDateByCode(from)?.startdate
  const end = findDateByCode(to)?.enddate

  return {
    dateFrom: start ? dayjs(start).toISOString() : undefined,
    /* Semester end in db is always 01-08-yyyy, so a day into the next semester */
    dateTo: end ? dayjs(end).subtract(1, 'day').toISOString() : undefined,
  }
}

export type CourseAttainmentsByStudent = Map<string, FormattedStudent['courses']>

export const getCourseAttainmentsInRange = (
  students: FormattedStudent[],
  courseIds: string[],
  from: string,
  to: string
): CourseAttainmentsByStudent =>
  new Map(
    students.map(({ studentNumber, courses }) => [
      studentNumber,
      courses.filter(course => courseIds.includes(course.course_id) && isDateInRange(course.date, from, to)),
    ])
  )

export const getStudentRelevantProgrammes =
  (
    courseIds: string[],
    allSemesters: any,
    dateFrom: string,
    dateTo: string,
    semesterCode: number,
    getTextIn: GetTextIn
  ) =>
  (students: FormattedStudent[]) => {
    return students.reduce<Map<string, string>>((programmes, student) => {
      const programme = findCorrectProgramme(
        student,
        courseIds,
        allSemesters,
        new Date(dateFrom),
        new Date(dateTo),
        semesterCode
      )

      programmes.set(student.studentNumber, getTextIn(programme.name) ?? '')
      return programmes
    }, new Map())
  }
