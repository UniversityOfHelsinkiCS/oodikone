import { Op } from 'sequelize'

import { CreditTypeCode } from '@oodikone/shared/types'
import { CourseModel, CourseProviderModel, CreditModel, OrganizationModel } from '../../models'
import { formatCredit } from './format'
import { now } from '../../util/clock'
import { dateMaxFromList } from '@oodikone/shared/util/datetime'

export const getCreditsForProvider = async (
  organizationIds: string[],
  courseIds: string[],
  validityPeriod: { from: Date | null; to: Date | null },
  since: Date
) => {
  const credits = await CreditModel.findAll({
    include: {
      model: CourseModel,
      attributes: ['groupId'],
    },
    where: {
      course_id: { [Op.in]: courseIds },
      attainment_date: {
        [Op.gte]: validityPeriod.from ? dateMaxFromList(validityPeriod.from, new Date(since)) : new Date(since),
        [Op.lt]: validityPeriod.to ?? now(),
      },
      isStudyModule: { [Op.not]: true },
      credittypecode: CreditTypeCode.PASSED,
    },
    raw: true,
    nest: true,
  })

  const providers = await CourseProviderModel.findAll({
    where: { coursecode: { [Op.in]: credits.map(cr => cr.course.groupId) } },
    raw: true,
  })

  if (providers.length === 0) return []
  // NOTE: If providers is not empty array, we know groupBy will not be empty object => not Partial
  // For more information, see https://github.com/microsoft/TypeScript/issues/47171
  const courseGroupIdToProvider = Object.groupBy(providers, provider => provider.coursecode) as Record<
    string,
    CourseProviderModel[]
  >

  const courseGroupIdToShare = (courseGroupId: string, attainmentDate: Date) => {
    const providers = courseGroupIdToProvider[courseGroupId]
    const relevantProvider = providers?.find(p => organizationIds.includes(p.organizationcode))

    if (!relevantProvider?.shares) return 0
    const relevantShare = relevantProvider.shares
      .filter(share => {
        const startMatches = share.startDate == null || new Date(share.startDate) <= attainmentDate
        const endMatches = share.endDate == null || new Date(share.endDate) >= attainmentDate
        const bothArentNull = share.startDate != null || share.endDate != null
        return startMatches && endMatches && bothArentNull
      })
      // The next mess is for cases where there are multiple shares with only startdate or enddate.
      // This isn't pretty and it may not be 100% correct but because the
      // data is all over the place, this is best approximation for now.
      .sort((a, b) => {
        if (!b?.startDate || !a?.startDate) return 0
        return new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
      })
      .sort((a, b) => {
        if (!b?.endDate || !a?.endDate) return 0
        return new Date(b.endDate).getTime() - new Date(a.endDate).getTime()
      })[0]

    // Odd logic, but if there are multiple providers for same course group, if no fitting dates are
    // not found for our relevant provider, we can assume the share of that date is of some other provider.
    // But if only 1 provider exists, we can assume it has share of 1.
    if (!relevantShare) {
      if (providers.length > 1) return 0
      return 1
    }
    return relevantShare.share
  }

  return credits
    .map(cr => ({ ...cr, credits: cr.credits * courseGroupIdToShare(cr.course.groupId, cr.attainment_date) }))
    .map(formatCredit)
}

export const getTransferredCredits = async (
  organizationIds: string[],
  validityPeriod: { from: Date | null; to: Date | null },
  since: Date
) =>
  await CreditModel.findAll({
    attributes: ['id', 'course_code', 'credits', 'attainment_date', 'createdate'],
    include: {
      model: CourseModel,
      attributes: ['code'],
      required: true,
      include: [
        {
          model: OrganizationModel,
          required: true,
          where: {
            id: { [Op.in]: organizationIds },
          },
        },
      ],
    },
    where: {
      credittypecode: CreditTypeCode.APPROVED,
      isStudyModule: {
        [Op.not]: true,
      },
      createdate: {
        [Op.gte]: validityPeriod.from ? dateMaxFromList(validityPeriod.from, new Date(since)) : new Date(since),
        [Op.lt]: validityPeriod.to ?? now(),
      },
    },
  })

export const getStudyRightThesisCredits = async (thesisType: string[], studyRightIds: string[]) =>
  await CreditModel.findAll({
    attributes: ['attainment_date', 'student_studentnumber'],
    include: {
      model: CourseModel,
      attributes: [],
      where: {
        course_unit_type: {
          [Op.in]: thesisType,
        },
      },
    },
    where: {
      credittypecode: CreditTypeCode.PASSED,
      isStudyModule: {
        [Op.not]: true,
      },
      studyright_id: {
        [Op.in]: studyRightIds,
      },
    },
  })

export const getOrganizationThesisCredits = async (provider: string, thesisType: string[], studentnumbers: string[]) =>
  await CreditModel.findAll({
    attributes: ['attainment_date', 'student_studentnumber'],
    include: {
      model: CourseModel,
      attributes: [],
      where: {
        course_unit_type: {
          [Op.in]: thesisType,
        },
      },
      include: [
        {
          model: OrganizationModel,
          attributes: [],
          through: {
            attributes: [],
          },
          where: {
            code: provider,
          },
        },
      ],
    },
    where: {
      credittypecode: CreditTypeCode.PASSED,
      isStudyModule: {
        [Op.not]: true,
      },
      student_studentnumber: {
        [Op.in]: studentnumbers,
      },
    },
  })
