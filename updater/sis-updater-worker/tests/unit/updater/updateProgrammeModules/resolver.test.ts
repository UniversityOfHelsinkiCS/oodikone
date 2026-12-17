import type { Knex } from 'knex'
import { describe, expect, it } from 'vitest'

import { createImporterRowCache, ModuleResolver } from '@/updater/updateProgrammeModules/resolver'

const rows: Record<string, Array<Record<string, unknown>>> = {
  modules: [
    {
      id: 'sm-1',
      group_id: 'sm-group-1',
      code: 'SM1',
      name: { fi: 'Opintokokonaisuus' },
      type: 'StudyModule',
      study_level: 'urn:code:study-level:intermediate-studies',
      rule: { type: 'CourseUnitRule', courseUnitGroupId: 'cu-group-1' },
    },
  ],
  course_units: [
    {
      id: 'cu-1',
      group_id: 'cu-group-1',
      code: 'CU1',
      name: { fi: 'Kurssi' },
      study_level: 'urn:code:study-level:basic-studies',
    },
  ],
}

type Query = { table: string; columns: string[]; groupId: string }

const createFakeKnex = () => {
  const queries: Query[] = []
  const knex = ((table: string) => ({
    select: (columns: string[]) => ({
      where: ({ group_id }: { group_id: string }) => {
        queries.push({ table, columns, groupId: group_id })
        return Promise.resolve(rows[table].filter(row => row.group_id === group_id))
      },
    }),
  })) as unknown as Knex
  return { knex, queries }
}

const moduleRule = { type: 'ModuleRule', moduleGroupId: 'sm-group-1' }

describe('ModuleResolver', () => {
  it('resolves modules and their courses with study levels', async () => {
    const { knex } = createFakeKnex()

    const [studyModule] = await new ModuleResolver(knex).resolve(moduleRule)
    const [course] = studyModule.children

    expect(studyModule).toMatchObject({ id: 'sm-1', type: 'module', studyLevel: rows.modules[0].study_level })
    expect(course).toMatchObject({ id: 'cu-1', type: 'course', studyLevel: rows.course_units[0].study_level })
  })

  it('queries each module and course group only once when resolvers share a row cache', async () => {
    const { knex, queries } = createFakeKnex()
    const rowCache = createImporterRowCache()

    await new ModuleResolver(knex, rowCache).resolve(moduleRule)
    await new ModuleResolver(knex, rowCache).resolve(moduleRule)

    expect(queries.map(({ table, groupId }) => `${table}:${groupId}`)).toEqual([
      'modules:sm-group-1',
      'course_units:cu-group-1',
    ])
  })

  it('numbers the order separately for each resolver even with a shared row cache', async () => {
    const { knex } = createFakeKnex()
    const rowCache = createImporterRowCache()

    for (let i = 0; i < 2; i++) {
      const [studyModule] = await new ModuleResolver(knex, rowCache).resolve(moduleRule)
      expect(studyModule.order).toBe(2)
      expect(studyModule.children[0].order).toBe(1)
    }
  })

  it('selects only the columns the resolver uses', async () => {
    const { knex, queries } = createFakeKnex()

    await new ModuleResolver(knex).resolve(moduleRule)

    const columnsByTable = Object.fromEntries(queries.map(({ table, columns }) => [table, columns]))
    expect(columnsByTable.modules).toContain('rule')
    expect(columnsByTable.course_units).toEqual(['id', 'group_id', 'code', 'name', 'study_level', 'validity_period'])
  })
})
