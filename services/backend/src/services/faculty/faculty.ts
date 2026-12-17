import { groupBy, orderBy } from 'lodash-es'
import { QueryTypes } from 'sequelize'

import { Organization } from '@oodikone/shared/models'
import { ProgrammeModuleWithRelevantAttributes } from '@oodikone/shared/types'
import { programmeCodes } from '../../config/programmeCodes'
import { dbConnections } from '../../database/connection'
import { OrganizationModel } from '../../models'
import { ApplicationError } from '../../util/customErrors'
import { now } from '../../util/clock'
import { isRelevantProgramme } from '../studyProgramme/studyProgrammeHelpers'

const { sequelize } = dbConnections

// Some programme modules are not directly associated to a faculty (organization).
// Some have intermediate organizations, such as department, so the connection must be digged up
const getProgrammeModulesOfOrganization = async (
  organizationId: string,
  onlyNewProgrammes: boolean,
  nonDegreeEducations: boolean
) => {
  const programmesOfOrganization: Array<Omit<ProgrammeModuleWithRelevantAttributes, 'progId'> & { validFrom: Date }> =
    await sequelize.query(
      `
      SELECT
        code,
        curriculum_period_ids as "curriculumPeriodIds",
        degree_programme_type as "degreeProgrammeType",
        name,
        valid_from as "validFrom"
      FROM programme_modules
      WHERE organization_id IN (
        WITH RECURSIVE cte AS (
          SELECT id, parent_id
          FROM organization
          WHERE parent_id = :organizationId OR id = :organizationId
          UNION ALL
          SELECT o.id, o.parent_id
          FROM organization o
          INNER JOIN cte ON o.parent_id = cte.id
        )
        SELECT DISTINCT(id) FROM cte
      )
      AND degree_programme_type IS ${nonDegreeEducations ? 'NULL' : 'NOT NULL'}
      ORDER BY code
    `,
      {
        type: QueryTypes.SELECT,
        replacements: { organizationId },
      }
    )
  const programmesWithProgIds = programmesOfOrganization.map(programme => ({
    ...programme,
    progId:
      programme.code in programmeCodes ? programmeCodes[programme.code as keyof typeof programmeCodes] : programme.code,
  }))
  const programmesGroupedByCode = groupBy(orderBy(programmesWithProgIds, ['validFrom'], ['desc']), prog => prog.code)
  const relevantProgrammes: ProgrammeModuleWithRelevantAttributes[] = []

  for (const programmeVersions of Object.values(programmesGroupedByCode)) {
    // Programmes are ordered by valid_from in descending order, so the first one whose valid_from date isn't in the future, is the newest version
    const newestProgrammeVersion = programmeVersions.find(prog => now() >= prog.validFrom)
    if (!newestProgrammeVersion) {
      continue
    }
    const { code, name, degreeProgrammeType, progId } = newestProgrammeVersion

    const shouldIncludeProgramme = !onlyNewProgrammes || isRelevantProgramme(code)

    if (shouldIncludeProgramme) {
      relevantProgrammes.push({
        code,
        curriculumPeriodIds: programmeVersions.map(prog => prog.curriculumPeriodIds).flat(),
        degreeProgrammeType,
        name,
        progId,
      })
    }
  }
  return relevantProgrammes
}

export const getDegreeProgrammesOfOrganization = (organizationId: string, onlyNewProgrammes: boolean) =>
  getProgrammeModulesOfOrganization(organizationId, onlyNewProgrammes, false)

export const getNonDegreeEducationsOfOrganization = (organizationId: string) =>
  getProgrammeModulesOfOrganization(organizationId, false, true)

export type ProgrammesOfOrganization = ProgrammeModuleWithRelevantAttributes[]

export const getDegreeProgrammesOfFaculty = async (facultyCode: string, onlyNewProgrammes: boolean) => {
  const organization: Pick<OrganizationModel, 'id'> | null = await OrganizationModel.findOne({
    raw: true,
    attributes: ['id'],
    where: {
      code: facultyCode,
    },
  })
  if (!organization) {
    throw new ApplicationError(`The organization with the code ${facultyCode} was not found.`)
  }
  return getDegreeProgrammesOfOrganization(organization.id, onlyNewProgrammes)
}

export const getFacultyCodeById = async (facultyId: string): Promise<Pick<Organization, 'code'> | null> =>
  OrganizationModel.findOne({
    attributes: ['code'],
    where: {
      id: facultyId,
    },
  })
