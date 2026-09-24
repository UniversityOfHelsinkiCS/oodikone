import { flatten, flattenDeep, keyBy } from 'lodash-es'
import { Op } from 'sequelize'

import { dbConnections } from '../../db/connection'
import { selectFromByIds, bulkCreate } from '../../db/index'
import { Studyplan, StudyplanCourse } from '../../db/models/index'
import { isBaMa } from '../../utils/index'
import { studyplanMapper, studyplanCourseRows, sanitizeCourseCode } from '../mapper'
import { getEducation } from '../shared'

const replaceStudyplanCourses = async studyplans => {
  if (!studyplans.length) return

  const studyplanIds = studyplans.map(({ id }) => id)
  await dbConnections.sequelize.transaction(async transaction => {
    await StudyplanCourse.destroy({ where: { studyplan_id: studyplanIds }, transaction })
    // A concurrent job for the same student may have inserted the same rows
    await StudyplanCourse.bulkCreate(studyplanCourseRows(studyplans), { transaction, ignoreDuplicates: true })
  })
}

export const saveStudyplans = async mappedPlans => {
  const lastPlanPerId = Object.values(keyBy(mappedPlans, 'id'))
  try {
    await bulkCreate(Studyplan, lastPlanPerId)
  } catch (error) {
    if (!(error instanceof AggregateError)) throw error
    const failedIds = new Set(error.errors.map(({ entity }) => entity.id))
    await replaceStudyplanCourses(lastPlanPerId.filter(({ id }) => !failedIds.has(id)))
    throw error
  }
  await replaceStudyplanCourses(lastPlanPerId)
}

export const updateStudyplans = async (
  studyplansAll: any[],
  personIds,
  personIdToStudentNumber,
  groupedStudyRightSnapshots
) => {
  const studyplans = studyplansAll.filter(plan => plan.primary)
  const attainments = await selectFromByIds('attainments', personIds, 'person_id')
  const programmeModules = (
    await selectFromByIds(
      'modules',
      Array.from(new Set(flatten(studyplans.map(plan => plan.module_selections.map(module => module.moduleId)))))
    )
  ).concat(
    await selectFromByIds(
      'modules',
      attainments.map(a => a.module_group_id).filter(id => !!id),
      'group_id'
    )
  )

  const educationHasStudyRight = Object.keys(groupedStudyRightSnapshots).reduce((acc, k) => {
    const sorted = groupedStudyRightSnapshots[k]
      .filter(s => new Date(s.snapshot_date_time) <= new Date())
      .sort((a, b) => new Date(b.snapshot_date_time).getTime() - new Date(a.snapshot_date_time).getTime())
    if (!sorted.length) return acc
    const { education_id, person_id } = sorted[0]
    acc[education_id] ??= {}
    acc[education_id][person_id] = true
    return acc
  }, {})

  const educationStudyrights = Object.keys(groupedStudyRightSnapshots).reduce((acc, k) => {
    const sorted = groupedStudyRightSnapshots[k]
      .filter(s => new Date(s.snapshot_date_time) <= new Date())
      .sort((a, b) => new Date(b.snapshot_date_time).getTime() - new Date(a.snapshot_date_time).getTime())
    if (!sorted.length) return acc
    const { education_id, person_id, id } = sorted[0]
    const educationType = getEducation(education_id)
    const hasBaMa = educationType && isBaMa(educationType)
    acc[education_id] ??= {}
    acc[education_id][person_id] = {
      personId: person_id,
      studyRightId: id,
      hasBaMaEducation: hasBaMa,
    }
    return acc
  }, {})

  const filteredPlans = studyplans.filter(p => educationHasStudyRight[p.root_id]?.[p.user_id])

  const courseUnitSelections = flatten(studyplans.map(plan => plan.course_unit_selections.map(cu => cu.courseUnitId)))
  const courseUnitSelectionSubstitutedBy = flattenDeep(
    studyplans.map(plan =>
      plan.course_unit_selections.filter(cu => cu.substitutedBy.length).map(cu => cu.substitutedBy.map(sub => sub))
    )
  )

  const courseUnits = await selectFromByIds(
    'course_units',
    Array.from(
      new Set(
        courseUnitSelections
          .concat(courseUnitSelectionSubstitutedBy)
          .concat(...attainments.filter(a => !!a.course_unit_id).map(a => a.course_unit_id))
      )
    )
  )

  const attainmentIdToAttainment = attainments.reduce((res, cur) => {
    res[cur.id] = cur
    return res
  }, {})

  const courseUnitIdToAttainment = attainments.reduce((res, cur) => {
    if (!cur.course_unit_id) return res
    res[cur.course_unit_id] ??= {}
    res[cur.course_unit_id][cur.person_id] ??= []
    res[cur.course_unit_id][cur.person_id].push(cur)
    return res
  }, {})

  const moduleAttainments = attainments.reduce((res, attainment) => {
    if (!attainment.module_id) return res
    res[attainment.module_id] ??= {}
    res[attainment.module_id][attainment.person_id] = attainment
    return res
  }, {})

  const {
    types: programmeModuleIdToType,
    codes: programmeModuleIdToCode,
    periodIds: programmeModuleIdToValidityPeriod,
  } = programmeModules.reduce(
    ({ types, codes, periodIds }, cur) => {
      types[cur.id] = cur.type
      codes[cur.id] = cur.code
      periodIds[cur.id] = cur.curriculum_period_ids
      return { types, codes, periodIds }
    },
    {
      types: {},
      codes: {},
      periodIds: {},
    }
  )

  const courseUnitIdToCode = courseUnits.reduce((res, cur) => {
    res[cur.id] = cur.code
    return res
  }, {})

  const childModules = studyplans.reduce((res, cur) => {
    cur.module_selections.forEach(module => {
      res[module.parentModuleId] ??= new Set()
      res[module.parentModuleId].add(module.moduleId)
    })
    return res
  }, {})

  const findDegreeProgrammes = (programId: string, handledProgrammeIds: Set<string>): string[] => {
    if (programmeModuleIdToType[programId] === 'DegreeProgramme') return [programId]
    if (!childModules[programId]) return []
    handledProgrammeIds.add(programId)

    const programmes: string[] = []
    childModules[programId].forEach((child: string) => {
      if (!handledProgrammeIds.has(child)) programmes.push(...findDegreeProgrammes(child, handledProgrammeIds))
    })
    return programmes
  }

  // Custom attainments aren't backed by an existing CU, so they fall back to their own code
  const getCourseIdsFromAttainment = attainment => {
    if (!attainment) return []

    if (attainment.code && attainment.type === 'CustomCourseUnitAttainment')
      return [sanitizeCourseCode(attainment.code)]

    if (attainment.nodes?.length)
      return flatten(
        attainment.nodes
          .filter(node => node.attainmentId)
          .map(node => getCourseIdsFromAttainment(attainmentIdToAttainment[node.attainmentId]))
      )

    if (attainment.code) return [attainment.code]

    const { course_unit_id, module_id } = attainment
    const id = course_unit_id || module_id

    return id ? [id] : []
  }

  const getModuleIdsFromAttainment = attainment => {
    if (!attainment) return []

    const childModuleIds = flatten(
      (attainment.nodes ?? [])
        .filter(node => node.attainmentId)
        .map(node => getModuleIdsFromAttainment(attainmentIdToAttainment[node.attainmentId]))
    )

    if (attainment.code && attainment.type === 'CustomModuleAttainment')
      return [sanitizeCourseCode(attainment.code), ...childModuleIds]

    const { module_id } = attainment
    const isStudyModule = module_id && programmeModuleIdToType[module_id] === 'StudyModule'
    return isStudyModule ? [module_id, ...childModuleIds] : childModuleIds
  }

  const getAttainmentsFromAttainment = attainment => {
    if (!attainment) return []
    if (attainment.nodes?.length)
      return flatten(
        attainment.nodes
          .filter(node => node.attainmentId)
          .map(node => getAttainmentsFromAttainment(attainmentIdToAttainment[node.attainmentId]))
      )
    return [attainment]
  }

  const studyplanIdToDegreeProgrammes = studyplans.reduce((res, cur) => {
    res[cur.id] = findDegreeProgrammes(cur.root_id, new Set())
    return res
  }, {})

  const moduleIdToParentDegreeProgramme: Record<string, string[]> = {}
  const mapParentDegreeProgrammes = (moduleId: string, degreeProgrammeId: string, handledModuleIds: Set<string>) => {
    moduleIdToParentDegreeProgramme[moduleId] ??= []
    moduleIdToParentDegreeProgramme[moduleId].push(degreeProgrammeId)
    handledModuleIds.add(moduleId)
    if (!childModules[moduleId]) return

    childModules[moduleId].forEach((child: string) => {
      if (!handledModuleIds.has(child)) mapParentDegreeProgrammes(child, degreeProgrammeId, handledModuleIds)
    })
  }

  studyplans.forEach(plan => {
    studyplanIdToDegreeProgrammes[plan.id].forEach((programmeId: string) => {
      mapParentDegreeProgrammes(programmeId, programmeId, new Set())
    })
  })

  const studyPlanIdToDegrees = filteredPlans.reduce((res, cur) => {
    const degreeProgrammeModules = cur.module_selections.filter(({ parentModuleId }) => parentModuleId === cur.root_id)
    res[cur.id] = degreeProgrammeModules.map(({ moduleId }) => moduleId)
    return res
  }, {})

  const moduleIdToParentModuleCode = Object.entries(moduleIdToParentDegreeProgramme).reduce(
    (acc, [moduleId, degreeProgrammeIds]) => {
      const codes = new Set<string>()
      for (const programmeId of degreeProgrammeIds) {
        codes.add(programmeModuleIdToCode[programmeId])
      }
      acc[moduleId] = codes
      return acc
    },
    {}
  )

  const mapStudyplan = studyplanMapper(
    programmeModuleIdToValidityPeriod,
    personIdToStudentNumber,
    programmeModuleIdToCode,
    programmeModuleIdToType,
    moduleIdToParentModuleCode,
    courseUnitIdToCode,
    moduleAttainments,
    attainmentIdToAttainment,
    courseUnitIdToAttainment,
    studyPlanIdToDegrees,
    educationStudyrights,
    getCourseIdsFromAttainment,
    getModuleIdsFromAttainment,
    getAttainmentsFromAttainment,
    attainments
  )

  const mappedPlans = flatten(
    filteredPlans.filter(p => educationHasStudyRight[p.root_id]?.[p.user_id]).map(mapStudyplan)
  ).filter(p => !!p)
  await saveStudyplans(mappedPlans)
}

// When updating students, studyplans sometimes are not updated. Check which aren't updated
export const findStudentsToReupdate = async (personIds, personIdToStudentNumber, iteration = 0) => {
  if (iteration > 0) return
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  const students = await Studyplan.findAll({
    where: {
      updatedAt: { [Op.lt]: yesterday },
      studentnumber: { [Op.in]: personIds.map(id => personIdToStudentNumber[id]) },
    },
    attributes: ['studentnumber'],
  })
  const studentNumberToPersonId = Object.entries<any>(personIdToStudentNumber).reduce((obj, cur) => {
    const [personId, studentnumber] = cur
    obj[studentnumber] = personId
    return obj
  }, {})

  return students.map(s => studentNumberToPersonId[s.studentnumber])
}
