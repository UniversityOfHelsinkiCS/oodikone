import { assert, describe, it } from 'vitest'

import { getProgrammeDetails } from '@/components/PopulationComponents/Students/Table/GeneralTab/format/util'
import { createStudent, createStudyRight, createStudyRightElement } from '@oodikone/shared/test/utils'

const student = createStudent({
  studyRights: [
    createStudyRight({
      semesterEnrollments: [],
      studyRightElements: [createStudyRightElement({ code: 'MH50_001', graduated: true })],
    }),
  ],
})

const getPrimaryProgrammeCode = (programme: string | undefined) =>
  getProgrammeDetails({ programme, isMastersProgramme: false, currentSemester: null, year: null })(student)
    .primaryProgramme?.code

void describe('getProgrammeDetails', () => {
  void it('should not fall back to another programme when the selected programme is not found', () => {
    assert.strictEqual(getPrimaryProgrammeCode('EDUK240'), undefined)
  })

  void it('should use the latest programme when none is selected, even if it is not active', () => {
    assert.strictEqual(getPrimaryProgrammeCode(undefined), 'MH50_001')
  })
})
