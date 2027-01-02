import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { dbConnections } from '@/db/connection'
import { ModuleResolver } from '@/updater/updateProgrammeModules/resolver'

import { closeConnections, connectToDatabases } from '../utils'

const REFERS_TO_EXISTING_COURSE = `exists (
  select 1
  from jsonb_path_query(modules.rule::jsonb, '$.**.courseUnitGroupId') as course_group_id
  join course_units on course_units.group_id = course_group_id #>> '{}'
)`

const findCourses = (node: any): any[] => {
  if (Array.isArray(node)) return node.flatMap(findCourses)
  if (node?.type === 'course') return [node]
  return findCourses(node?.children ?? [])
}

describe('ModuleResolver', () => {
  beforeAll(async () => {
    await connectToDatabases()
  })

  afterAll(async () => {
    await closeConnections()
  })

  it('resolves modules and their courses with study levels', async () => {
    const studyModule = await dbConnections
      .knex('modules')
      .where({ type: 'StudyModule' })
      .whereNot('code', 'like', 'KK-%')
      .whereRaw(REFERS_TO_EXISTING_COURSE)
      .orderBy('id')
      .first()

    const resolved = await new ModuleResolver(dbConnections.knex).resolve({
      type: 'ModuleRule',
      moduleGroupId: studyModule.group_id,
    })

    expect(resolved.find(({ id }) => id === studyModule.id)).toMatchObject({
      type: 'module',
      code: studyModule.code,
      studyLevel: studyModule.study_level,
    })
    const courses = findCourses(resolved)
    expect(courses.length).toBeGreaterThan(0)
    const courseUnits = await dbConnections
      .knex('course_units')
      .select(['id', 'code', 'study_level'])
      .whereIn(
        'id',
        courses.map(({ id }) => id)
      )
    expect(courses.map(({ id, code, studyLevel }) => ({ id, code, study_level: studyLevel }))).toEqual(
      expect.arrayContaining(courseUnits)
    )
    expect(courseUnits).toHaveLength(new Set(courses.map(({ id }) => id)).size)
  })
})
