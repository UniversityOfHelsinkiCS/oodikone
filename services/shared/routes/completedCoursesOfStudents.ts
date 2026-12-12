import type { CompletedCoursesCourse, CompletedCoursesStudent } from '../types'

export type CompletedCoursesRes = {
  discardedStudentNumbers: string[]
  students: Omit<CompletedCoursesStudent, 'allEnrollments'>[]
  courses: CompletedCoursesCourse[]
}

export type CompletedCoursesReq = {
  courseCodes: string[]
  studentNumbers: string[]
}

export type SavedCompletedCoursesSearch = {
  id: string
  userId: string
  name: string
  courseCodes: string[]
  studentNumbers: string[]
  updatedAt: string
}

export type CreateCompletedCoursesSearchReq = CompletedCoursesReq & { name: string }
