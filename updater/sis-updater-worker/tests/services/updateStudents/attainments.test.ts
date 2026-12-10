import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { dbConnections } from '@/db/connection'
import { Course, Credit, CreditTeacher } from '@/db/models/index'
import { loadMapsIfNeeded } from '@/updater/shared'
import { updateAttainments } from '@/updater/updateStudents/attainments'

import { closeConnections, connectToDatabases, createTestStudent, deleteTestStudent } from '../utils'

const STUDENT_NUMBER = 'updater-attainments-test-student'
const PERSON_ID = 'updater-attainments-test-person'
const NEW_CUSTOM_COURSE_CODE = 'UPDATTTEST-1'
const EXISTING_CUSTOM_COURSE_CODE = 'UPDATTTEST-2'
const MODULE_GROUP_ID = 'updater-attainments-test-SM-1'
const CUSTOM_MODULE_GROUP_ID = 'updater-attainments-test-SM-2'
const testCourseIds = [NEW_CUSTOM_COURSE_CODE, EXISTING_CUSTOM_COURSE_CODE, MODULE_GROUP_ID, CUSTOM_MODULE_GROUP_ID]

describe('updateAttainments', () => {
  let gradeScaleId: string
  let gradeId: string

  const attainment = (overrides: Record<string, unknown>) => ({
    misregistration: false,
    primary: true,
    state: 'ATTAINED',
    credits: 5,
    person_id: PERSON_ID,
    registration_date: '2020-01-10',
    grade_scale_id: gradeScaleId,
    grade_id: gradeId,
    organisations: [{ organisationId: 'org1', roleUrn: 'urn:code:organisation-role:responsible-organisation' }],
    attainment_date: '2020-01-15',
    course_unit_id: null,
    module_id: null,
    module_group_id: null,
    study_right_id: null,
    attainment_language_urn: 'urn:code:language:fi',
    acceptor_persons: [],
    study_level_urn: 'lvl1',
    course_unit_type_urn: 'type1',
    ...overrides,
  })

  const update = async (attainments: ReturnType<typeof attainment>[]) =>
    updateAttainments(attainments, { [PERSON_ID]: STUDENT_NUMBER }, new Set(), {})

  const findTestCourse = async (id: string) => Course.findByPk(id, { raw: true })

  beforeAll(async () => {
    await connectToDatabases()
    await loadMapsIfNeeded()
    await createTestStudent(STUDENT_NUMBER)

    const gradeScale = await dbConnections.knex('grade_scales').first()
    gradeScaleId = gradeScale.id
    gradeId = gradeScale.grades[0].localId
  })

  afterAll(async () => {
    await Course.destroy({ where: { id: testCourseIds } })
    await deleteTestStudent(STUDENT_NUMBER)
    await closeConnections()
  })

  it('maps a plain course unit attainment into a credit', async () => {
    const courseUnits = await dbConnections
      .knex('course_units')
      .select(['id', 'code'])
      .whereNot('code', 'like', 'A%')
      .limit(1000)
    const course = await Course.findOne({ where: { id: courseUnits.map(({ id }) => id) }, raw: true })
    const courseUnit = courseUnits.find(({ id }) => id === course!.id)

    await update([
      attainment({ id: 'updater-attainments-test-att-1', type: 'CourseUnitAttainment', course_unit_id: courseUnit.id }),
    ])

    const credit = await Credit.findByPk('updater-attainments-test-att-1', { raw: true })
    expect(credit).toMatchObject({
      student_studentnumber: STUDENT_NUMBER,
      course_id: courseUnit.id,
      course_code: courseUnit.code,
      credits: 5,
      is_open: false,
    })
    expect(await CreditTeacher.count({ where: { credit_id: 'updater-attainments-test-att-1' } })).toBe(0)
  })

  it('creates new custom course unit from an attainment', async () => {
    await update([
      attainment({
        id: 'updater-attainments-test-att-2',
        type: 'CustomCourseUnitAttainment',
        code: NEW_CUSTOM_COURSE_CODE,
        name: { fi: 'Testikurssi' },
      }),
    ])

    const course = await findTestCourse(NEW_CUSTOM_COURSE_CODE)
    expect(course).toMatchObject({ groupId: NEW_CUSTOM_COURSE_CODE, isCustom: true, name: { fi: 'Testikurssi' } })
    expect(await Credit.findByPk('updater-attainments-test-att-2', { raw: true })).toMatchObject({
      course_id: NEW_CUSTOM_COURSE_CODE,
      course_code: NEW_CUSTOM_COURSE_CODE,
    })
  })

  it('updates custom course unit with fields from a new attainment', async () => {
    await Course.create({
      id: EXISTING_CUSTOM_COURSE_CODE,
      groupId: null,
      code: EXISTING_CUSTOM_COURSE_CODE,
      name: { fi: 'Vanha nimi' },
      isStudyModule: false,
      isPrimary: true,
      isCustom: false,
      coursetypecode: 'lvl1',
      maxAttainmentDate: new Date('2019-06-01'),
      minAttainmentDate: new Date('2019-01-01'),
      substitutionGroups: [],
      courseUnitType: 'type1',
    })

    await update([
      attainment({
        id: 'updater-attainments-test-att-3',
        type: 'CustomCourseUnitAttainment',
        code: EXISTING_CUSTOM_COURSE_CODE,
        name: { fi: 'Uusi nimi' },
      }),
    ])

    const course = await findTestCourse(EXISTING_CUSTOM_COURSE_CODE)
    expect(course).toMatchObject({
      groupId: EXISTING_CUSTOM_COURSE_CODE,
      name: { fi: 'Uusi nimi' },
      maxAttainmentDate: new Date('2020-01-15'),
      minAttainmentDate: new Date('2019-01-01'),
      isCustom: true,
    })
  })

  it('marks placeholder modules as custom only when created from a custom attainment', async () => {
    await update([
      attainment({ id: 'updater-attainments-test-att-4', type: 'ModuleAttainment', module_group_id: MODULE_GROUP_ID }),
      attainment({
        id: 'updater-attainments-test-att-5',
        type: 'CustomModuleAttainment',
        module_group_id: CUSTOM_MODULE_GROUP_ID,
      }),
    ])

    expect(await findTestCourse(MODULE_GROUP_ID)).toMatchObject({ isStudyModule: true, isCustom: false })
    expect(await findTestCourse(CUSTOM_MODULE_GROUP_ID)).toMatchObject({ isStudyModule: true, isCustom: true })
  })
})
