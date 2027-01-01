import { Op } from 'sequelize'

import { programmeCodeToProviderCode } from '@oodikone/shared/util'
import { CourseModel, OrganizationModel, ProgrammeModuleModel } from '../models'

export const getAllProviders = async () => {
  const providers = OrganizationModel.findAll({
    raw: true,
    attributes: ['code', 'name'],
  })
  return providers
}

type ProgrammeVersion = { code: string; valid_from: Date | null }

/** Get correct validity period for a programme module that changes code
 * a date means there is a limit, null means no limit
 */
export const getCodePeriod = (code: string, versions: ProgrammeVersion[]) => {
  const earliestValidFromByCode = new Map<string, number>()
  for (const version of versions) {
    const start = new Date(version.valid_from ?? 0).getTime()
    earliestValidFromByCode.set(version.code, Math.min(start, earliestValidFromByCode.get(version.code) ?? Infinity))
  }

  const sortedEarliestValidFromEntries = [...earliestValidFromByCode].sort(([, a], [, b]) => a - b)
  const codeIndex = sortedEarliestValidFromEntries.findIndex(([versionCode, _]) => versionCode === code)
  if (codeIndex === -1) return { from: null, to: null }

  const isOldestCode = codeIndex === 0
  const nextCode = sortedEarliestValidFromEntries.at(codeIndex + 1)
  return {
    from: !isOldestCode ? new Date(sortedEarliestValidFromEntries[codeIndex][1]) : null, // Earliest => doesn't get a lower limit
    to: nextCode ? new Date(nextCode[1]) : null, // Latest => gets no upper limit
  }
}

export const getOrganizationIds = async (code: string) => {
  const programmeGroupId = (
    await ProgrammeModuleModel.findOne({
      raw: true,
      attributes: ['group_id'],
      where: { code },
    })
  )?.group_id

  const programmeVersions = programmeGroupId
    ? await ProgrammeModuleModel.findAll({
        raw: true,
        attributes: ['code', 'valid_from'],
        where: { group_id: programmeGroupId },
      })
    : [{ code, valid_from: null }]

  const programmeCodes = [
    ...new Set(
      programmeVersions.map(version => programmeCodeToProviderCode(version.code)).filter(code => code !== null)
    ),
  ]

  const organizations = await OrganizationModel.findAll({
    raw: true,
    attributes: ['id'],
    where: { code: { [Op.in]: programmeCodes } },
  })

  return { organizationIds: organizations.map(({ id }) => id), validityPeriod: getCodePeriod(code, programmeVersions) }
}

export const getCourseIdsOfProvider = async (organizationIds: string[]): Promise<string[]> => {
  const coursesByProvider = await CourseModel.findAll({
    raw: true,
    attributes: ['id', 'substitutionGroups'],
    include: {
      model: OrganizationModel,
      required: true,
      where: { id: { [Op.in]: organizationIds } },
      through: {
        attributes: [],
      },
    },
  })

  const directIds = coursesByProvider.map(({ id }) => id)
  const substitutionGroupIds = [
    ...new Set(coursesByProvider.flatMap(({ substitutionGroups }) => substitutionGroups ?? []).flat()),
  ]

  if (substitutionGroupIds.length === 0) return directIds

  const substitutionCourses = await CourseModel.findAll({
    raw: true,
    attributes: ['id'],
    where: { groupId: { [Op.in]: substitutionGroupIds } },
    include: {
      model: OrganizationModel,
      required: true,
      where: { id: { [Op.in]: organizationIds } },
      through: {
        attributes: [],
      },
    },
  })

  return [...new Set([...directIds, ...substitutionCourses.map(({ id }) => id)])]
}
