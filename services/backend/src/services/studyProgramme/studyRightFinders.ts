import { col, fn, Includeable, Op } from 'sequelize'

import { SISStudyRight } from '@oodikone/shared/models'
import { CreditTypeCode } from '@oodikone/shared/types'
import { StudentModel, SISStudyRightModel, SISStudyRightElementModel, CreditModel, StudyplanModel } from '../../models'

export const getStudyRightsInProgramme = async (
  programmeCode: string,
  onlyGraduated: boolean,
  includeStudentsAndCredits = false
) => {
  const where: Record<string, any> = { code: programmeCode }
  if (onlyGraduated) {
    where.graduated = true
  }

  const studyRightIds = (
    await SISStudyRightModel.findAll({
      raw: true,
      attributes: ['id'],
      include: {
        model: SISStudyRightElementModel,
        as: 'studyRightElements',
        attributes: [],
        where,
      },
    })
  ).map(sr => sr.id)

  const include: Includeable[] = [
    {
      model: SISStudyRightElementModel,
      as: 'studyRightElements',
      attributes: [
        'studyRightId',
        'phase',
        'code',
        'name',
        'startDate',
        'endDate',
        'graduated',
        'studyTrack',
        'degreeProgrammeType',
      ],
      // Joining hasMany includes in one query multiplies rows (elements × credits × study plans)
      separate: includeStudentsAndCredits,
    },
  ]

  if (includeStudentsAndCredits) {
    include.push(
      {
        model: StudentModel,
        attributes: ['studentnumber', 'gender_code', 'citizenships'],
        include: [
          {
            model: CreditModel,
            attributes: ['student_studentnumber', 'attainment_date', 'credits', 'course_code', 'course_id'],
            required: false,
            separate: true,
            where: {
              isStudyModule: false,
              credittypecode: {
                [Op.in]: [CreditTypeCode.PASSED, CreditTypeCode.APPROVED],
              },
            },
          },
        ],
      },
      {
        model: StudyplanModel,
        as: 'studyPlans',
        attributes: ['sis_study_right_id', 'included_courses', 'completed_credits'],
        required: false,
        separate: true,
        where: {
          programme_code: programmeCode,
        },
      }
    )
  }

  return (
    await SISStudyRightModel.findAll({
      attributes: ['id', 'extentCode', 'semesterEnrollments', 'studentNumber', 'transferInfo', 'endDate', 'cancelled'],
      include,
      where: {
        id: {
          [Op.in]: studyRightIds,
        },
      },
    })
  ).map(studyRight => studyRight.toJSON<SISStudyRight>())
}

export const getStudyTracksForProgramme = async (studyProgramme: string) => {
  const result: Array<Pick<SISStudyRightElementModel, 'studyTrack'>> = await SISStudyRightElementModel.findAll({
    attributes: [[fn('DISTINCT', col('study_track')), 'studyTrack']],
    where: {
      code: studyProgramme,
      study_track: { [Op.ne]: null },
    },
    raw: true,
  })

  return Object.assign(
    { [studyProgramme]: 'All students of the programme' },
    Object.fromEntries(result.map(({ studyTrack }) => [studyTrack!.code, studyTrack!.name]))
  )
}

export const getSISStudyRightsOfStudents = async (
  studentNumbers: string[]
): Promise<
  Pick<SISStudyRight, 'id' | 'studentNumber' | 'extentCode' | 'semesterEnrollments' | 'startDate' | 'endDate'>[]
> =>
  (
    await SISStudyRightModel.findAll({
      attributes: ['id', 'studentNumber', 'extentCode', 'semesterEnrollments', 'startDate', 'endDate'],
      where: {
        studentNumber: {
          [Op.in]: studentNumbers,
        },
      },
    })
  ).map(studyRight => studyRight.toJSON())
