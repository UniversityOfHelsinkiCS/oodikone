import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { dbConnections } from '@/db/connection'
import { Studyplan, StudyplanCourse } from '@/db/models/index'
import { saveStudyplans } from '@/updater/updateStudents/studyPlans'

import { closeConnections, connectToDatabases, createTestStudent, deleteTestStudent } from '../utils'

const STUDENT_NUMBER = 'updater-studyplans-test-student'
const FIRST_ID = 'updater-studyplans-test-1'
const SECOND_ID = 'updater-studyplans-test-2'

const studyplan = (id: string, includedCourses: string[], includedModules: string[] = []) => ({
  id,
  studentnumber: STUDENT_NUMBER,
  programme_code: 'updater-studyplans-test-programme',
  included_courses: includedCourses,
  includedModules,
})

const findStudyplanCourses = async (studyplanId: string) =>
  (await StudyplanCourse.findAll({ where: { studyplan_id: studyplanId }, raw: true })).map(
    ({ course_id }: any) => course_id
  )

describe('saveStudyplans', () => {
  beforeAll(async () => {
    await connectToDatabases()
    await createTestStudent(STUDENT_NUMBER)
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    await Studyplan.destroy({ where: { studentnumber: STUDENT_NUMBER } })
  })

  afterAll(async () => {
    await deleteTestStudent(STUDENT_NUMBER)
    await closeConnections()
  })

  it('replaces the studyplan courses of saved studyplans', async () => {
    await saveStudyplans([studyplan(FIRST_ID, ['old-cu'])])

    await saveStudyplans([studyplan(FIRST_ID, ['cu1'], ['mod1'])])

    expect(await Studyplan.findByPk(FIRST_ID, { raw: true })).toMatchObject({
      included_courses: ['cu1'],
      includedModules: ['mod1'],
    })
    expect(await findStudyplanCourses(FIRST_ID)).toEqual(expect.arrayContaining(['cu1', 'mod1']))
    expect(await findStudyplanCourses(FIRST_ID)).toHaveLength(2)
  })

  it('keeps only the last studyplan per id', async () => {
    await saveStudyplans([studyplan(FIRST_ID, ['cu1']), studyplan(FIRST_ID, ['cu2'])])

    expect(await Studyplan.findByPk(FIRST_ID, { raw: true })).toMatchObject({ included_courses: ['cu2'] })
    expect(await findStudyplanCourses(FIRST_ID)).toEqual(['cu2'])
  })

  it('replaces the studyplan courses of the other studyplans when some fail to save', async () => {
    const failing = { ...studyplan(FIRST_ID, ['cu1']), studentnumber: 'updater-studyplans-test-missing-student' }

    await expect(saveStudyplans([failing, studyplan(SECOND_ID, ['cu2'])])).rejects.toBeInstanceOf(AggregateError)

    expect(await Studyplan.findByPk(FIRST_ID)).toBeNull()
    expect(await findStudyplanCourses(FIRST_ID)).toEqual([])
    expect(await findStudyplanCourses(SECOND_ID)).toEqual(['cu2'])
  })

  it('skips the studyplan courses update when there are no studyplans', async () => {
    const transactionSpy = vi.spyOn(dbConnections.sequelize, 'transaction')

    await saveStudyplans([])

    expect(transactionSpy).not.toHaveBeenCalled()
  })
})
