import type { Knex } from 'knex'

const anyModule = rule => ({ id: rule.localId, name: 'Any module' })
const anyCourse = rule => ({ id: rule.localId, name: 'Any course' })
const unknownRule = rule => ({ type: rule.type, fact: 'Unhandled rule' })
const unknownModule = mod => ({ name: mod.name, type: 'unknown' })

const MODULE_COLUMNS = [
  'id',
  'group_id',
  'code',
  'name',
  'type',
  'study_level',
  'validity_period',
  'curriculum_period_ids',
  'rule',
]
const COURSE_UNIT_COLUMNS = ['id', 'group_id', 'code', 'name', 'study_level', 'validity_period']

export type ImporterRowCache = {
  modules: Map<string, any[]>
  courseUnits: Map<string, any[]>
}

export const createImporterRowCache = (): ImporterRowCache => ({ modules: new Map(), courseUnits: new Map() })

export class ModuleResolver {
  knex: Knex
  rowCache: ImporterRowCache
  moduleCache
  orderTable: Record<string, number>
  order: number

  constructor(knex: Knex, rowCache: ImporterRowCache = createImporterRowCache()) {
    this.knex = knex
    this.rowCache = rowCache
    this.moduleCache = {}
    this.orderTable = {}
    this.order = 1
  }

  getOrder(group_id: string) {
    const oldOrder = this.orderTable[group_id]
    if (oldOrder) return oldOrder
    const newOrder = this.order++
    this.orderTable[group_id] = newOrder
    return newOrder
  }

  createModule(mod, children) {
    if (!mod.id) return children
    const newMod = {
      id: mod.id,
      group_id: mod.group_id,
      code: mod.code,
      name: mod.name,
      type: 'module',
      studyLevel: mod.study_level,
      valid_from: mod?.validity_period?.startDate ?? null,
      valid_to: mod?.validity_period?.endDate ?? null,
      curriculum_period_ids: mod.curriculum_period_ids ?? [],
      order: this.getOrder(mod.group_id),
      children,
    }
    return newMod
  }

  createCourse(course) {
    return {
      id: course.id,
      group_id: course.group_id,
      code: course.code,
      name: course.name,
      studyLevel: course.study_level,
      type: 'course',
      valid_from: course.validity_period?.startDate ?? null,
      valid_to: course.validity_period?.endDate ?? null,
      curriculum_period_ids: [],
      order: this.getOrder(course.group_id),
    }
  }

  async getRowsByGroupId(table: string, columns: string[], cache: Map<string, any[]>, groupId: string) {
    const cachedRows = cache.get(groupId)
    if (cachedRows) return cachedRows
    const rows = await this.knex(table).select(columns).where({ group_id: groupId })
    cache.set(groupId, rows)
    return rows
  }

  async resolveSingleModule(mod) {
    if (mod.type === 'StudyModule') {
      const children = await this.resolve(mod.rule)
      return this.createModule(mod, children)
    }

    if (mod.type === 'GroupingModule') {
      const children = await this.resolve(mod.rule)
      return this.createModule(mod, children)
    }

    return unknownModule(mod)
  }

  async moduleResolver(rule) {
    const id = rule.moduleGroupId

    const modules = await this.getRowsByGroupId('modules', MODULE_COLUMNS, this.rowCache.modules, id)
    const children: any[] = []

    for (const mod of modules) {
      if (mod.code?.startsWith('KK-')) continue
      let result = this.moduleCache[mod.id]
      if (!result) {
        result = await this.resolveSingleModule(mod)
        this.moduleCache[mod.id] = result
      }
      children.push(result)
    }
    return children
  }

  async compositeResolver(rule) {
    const children: any[] = []
    for (const r of rule.rules) {
      const result = await this.resolve(r)
      children.push(result)
    }
    return children.filter(Boolean)
  }

  async courseResolver(rule) {
    const courseGroupId = rule.courseUnitGroupId
    const courses = await this.getRowsByGroupId(
      'course_units',
      COURSE_UNIT_COLUMNS,
      this.rowCache.courseUnits,
      courseGroupId
    )

    if (!courses) {
      return { error: 'could not find course' }
    }
    return courses.map(course => this.createCourse(course))
  }

  async resolve(rule): Promise<any> {
    if (rule.type === 'CreditsRule') {
      return await this.resolve(rule.rule)
    }
    if (rule.type === 'CompositeRule') {
      return await this.compositeResolver(rule)
    }
    if (rule.type === 'ModuleRule') {
      return await this.moduleResolver(rule)
    }
    if (rule.type === 'CourseUnitRule') {
      return await this.courseResolver(rule)
    }

    if (rule.type === 'AnyCourseUnitRule') {
      return anyCourse(rule)
    }

    if (rule.type === 'AnyModuleRule') {
      return anyModule(rule)
    }

    return unknownRule(rule)
  }
}
