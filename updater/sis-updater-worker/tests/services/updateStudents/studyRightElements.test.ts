import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'

import { dbConnections } from '@/db/connection'
import { SISStudyRight, SISStudyRightElement } from '@/db/models/index'
import { updateStudents } from '@/updater/updateStudents/index'

import { closeConnections, connectToDatabases, deleteTestStudent } from '../utils'

const STUDENT_NUMBER = 'updater-elements-test-student'
const PERSON_ID = 'updater-elements-test-person'
const STUDY_RIGHT_ID = 'updater-elements-test-study-right'
const PROGRAMME_GROUP_ID = 'updater-elements-test-programme'
const TRACK_GROUP_ID = 'updater-elements-test-track'
const PHASE_2_GROUP_ID = 'updater-elements-test-phase-2-programme'

const moduleVersion = (
  groupId: string,
  code: string,
  startDate: string,
  endDate: string | null,
  documentState = 'ACTIVE'
) => ({
  id: `${groupId}-${code}`,
  group_id: groupId,
  code,
  name: { fi: `Name of ${code}` },
  document_state: documentState,
  validity_period: { startDate, endDate },
})

const oldVersions = [
  moduleVersion(PROGRAMME_GROUP_ID, 'OLD', '2017-08-01', '2025-08-01'),
  moduleVersion(TRACK_GROUP_ID, 'OLD-track', '2017-08-01', '2025-08-01'),
]
const newVersions = [
  moduleVersion(PROGRAMME_GROUP_ID, 'NEW', '2025-08-01', null),
  moduleVersion(TRACK_GROUP_ID, 'NEW-track', '2025-08-01', null),
]

const studyRight = (educationId: string, graduationDate: string | null, overrides: Record<string, unknown> = {}) => ({
  id: STUDY_RIGHT_ID,
  person_id: PERSON_ID,
  education_id: educationId,
  document_state: 'ACTIVE',
  modification_ordinal: 1,
  snapshot_date_time: '2020-08-01',
  valid: { startDate: '2020-08-01', endDate: '2099-08-01' },
  accepted_selection_path: {
    educationPhase1GroupId: PROGRAMME_GROUP_ID,
    educationPhase1ChildGroupId: TRACK_GROUP_ID,
  },
  study_right_graduation: graduationDate ? { phase1GraduationDate: graduationDate } : null,
  ...overrides,
})

const insertTestStudent = async (studyRights: ReturnType<typeof studyRight>[]) => {
  await dbConnections.knex('persons').insert({ id: PERSON_ID, student_number: STUDENT_NUMBER })
  await dbConnections.knex('studyrights').insert(studyRights)
}

const findElements = async (where: Record<string, unknown> = {}) =>
  SISStudyRightElement.findAll({ where: { studyRightId: STUDY_RIGHT_ID, ...where }, raw: true })

const deleteTestData = async () => {
  await SISStudyRightElement.destroy({ where: { studyRightId: STUDY_RIGHT_ID } })
  await SISStudyRight.destroy({ where: { id: STUDY_RIGHT_ID } })
  await deleteTestStudent(STUDENT_NUMBER)
  await dbConnections.knex('studyrights').where({ id: STUDY_RIGHT_ID }).delete()
  await dbConnections.knex('persons').where({ id: PERSON_ID }).delete()
  await dbConnections
    .knex('modules')
    .whereIn('group_id', [PROGRAMME_GROUP_ID, TRACK_GROUP_ID, PHASE_2_GROUP_ID])
    .delete()
}

describe('study right elements when a programme code changes within a group id', () => {
  let educationId: string

  beforeAll(async () => {
    await connectToDatabases()
    const education = await dbConnections
      .knex('educations')
      .where({ education_type: 'urn:code:education-type:degree-education:doctor' })
      .first()
    educationId = education.id
  })

  afterEach(deleteTestData)

  afterAll(closeConnections)

  describe.each([
    ['old version inserted first', [...oldVersions, ...newVersions]],
    ['new version inserted first', [...newVersions, ...oldVersions]],
  ])('%s', (_, modules) => {
    const expectProgrammeVersion = async (graduationDate: string | null, code: string) => {
      await dbConnections.knex('modules').insert(modules)
      await insertTestStudent([studyRight(educationId, graduationDate)])

      await updateStudents([PERSON_ID])

      expect(await findElements()).toEqual([
        expect.objectContaining({
          code,
          name: { fi: `Name of ${code}` },
          studyTrack: { code: `${code}-track`, name: { fi: `Name of ${code}-track` } },
        }),
      ])
    }

    // FIXME: Waiting for a decision on which programme version ongoing students get
    it.skip('an ongoing student gets the new programme', async () => {
      await expectProgrammeVersion(null, 'NEW')
    })

    it('a student who graduated before the change keeps the old programme', async () => {
      await expectProgrammeVersion('2024-05-31', 'OLD')
    })
  })

  it('keeps the old element when the code changes between updates', async () => {
    await dbConnections.knex('modules').insert(oldVersions)
    await insertTestStudent([
      studyRight(educationId, null, {
        snapshot_date_time: '2025-09-01',
        valid: { startDate: '2025-09-01', endDate: '2099-08-01' },
      }),
    ])
    await updateStudents([PERSON_ID])
    expect(await findElements()).toEqual([expect.objectContaining({ code: 'OLD' })])

    await dbConnections.knex('modules').insert(newVersions)
    await updateStudents([PERSON_ID])

    const codes = (await findElements()).map(({ code }) => code)
    expect(codes.sort()).toEqual(['NEW', 'OLD'])
  })

  // FIXME: Waiting for a decision on which programme version ongoing students get
  it.skip('gives an ongoing phase 2 element, without a start date, the new programme', async () => {
    await dbConnections
      .knex('modules')
      .insert([
        ...oldVersions,
        moduleVersion(PHASE_2_GROUP_ID, 'OLD-phase-2', '2017-08-01', '2025-08-01'),
        moduleVersion(PHASE_2_GROUP_ID, 'NEW-phase-2', '2025-08-01', null),
      ])
    await insertTestStudent([
      studyRight(educationId, '2024-05-31', { snapshot_date_time: '2024-05-31' }),
      studyRight(educationId, null, {
        modification_ordinal: 2,
        snapshot_date_time: '2024-06-01',
        accepted_selection_path: {
          educationPhase1GroupId: PROGRAMME_GROUP_ID,
          educationPhase2GroupId: PHASE_2_GROUP_ID,
        },
      }),
    ])

    await updateStudents([PERSON_ID])

    expect(await findElements({ phase: 2 })).toEqual([
      expect.objectContaining({ code: 'NEW-phase-2', name: { fi: 'Name of NEW-phase-2' }, startDate: null }),
    ])
  })

  it.each(['DRAFT', 'DELETED'])('ignores a newer %s version of the programme', async documentState => {
    await dbConnections
      .knex('modules')
      .insert([...oldVersions, moduleVersion(PROGRAMME_GROUP_ID, 'UNPUBLISHED', '2024-08-01', null, documentState)])
    await insertTestStudent([
      studyRight(educationId, null, {
        snapshot_date_time: '2025-01-01',
        valid: { startDate: '2025-01-01', endDate: '2099-08-01' },
      }),
    ])

    await updateStudents([PERSON_ID])

    expect(await findElements()).toEqual([expect.objectContaining({ code: 'OLD', name: { fi: 'Name of OLD' } })])
  })
})
