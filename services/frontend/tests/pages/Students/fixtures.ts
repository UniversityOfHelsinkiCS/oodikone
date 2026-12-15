import type { Absence } from '@/types/students'
import type { StudentPageStudent } from '@oodikone/shared/types/studentData'

type Course = StudentPageStudent['courses'][number]

export const programmeCode = 'KH50_001'

export const course = (code: string, date: string, grade: string, name = code): Course =>
  ({
    course: { code, name: { fi: name, en: name }, groupId: code },
    date,
    grade,
    passed: grade !== 'Hyl.',
    credits: 5,
    credittypecode: 4,
    isStudyModuleCredit: true,
    isOpenCourse: false,
  }) as unknown as Course

export const student = ({
  courses = [],
  graduated = false,
  semesterEnrollments = null,
}: {
  courses?: Course[]
  graduated?: boolean
  semesterEnrollments?: null
} = {}): StudentPageStudent =>
  ({
    studentNumber: '010000001',
    sisPersonId: 'hy-hlo-123',
    name: 'Testinen Teppo',
    firstNames: 'Teppo',
    lastName: 'Testinen',
    email: 'teppo.testinen@example.com',
    credits: 180,
    started: '2017-08-01',
    updatedAt: '2024-01-02T10:00:00.000Z',
    tags: [],
    studyplans: [],
    courses,
    studyRights: [
      {
        id: 'sr-1',
        startDate: '2017-08-01',
        semesterEnrollments,
        studyRightElements: [{ code: programmeCode, graduated, name: { fi: 'Matematiikka', en: 'Mathematics' } }],
      },
    ],
  }) as unknown as StudentPageStudent

export const absence = (startDate: string, endDate: string): Absence =>
  ({ startDate, endDate, semestercode: 0, enrollmenttype: 2, statutoryAbsence: false }) as unknown as Absence
