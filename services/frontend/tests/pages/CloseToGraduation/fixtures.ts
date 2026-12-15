import type { CloseToGraduationResBody } from '@oodikone/shared/routes/closeToGraduation'
import type { CloseToGraduationData } from '@oodikone/shared/routes/populations'
import type { DegreeProgrammeType } from '@oodikone/shared/types'

type CodeAndName = { code: string; name: string }

const BACHELOR = 'urn:code:degree-program-type:bachelors-degree' as DegreeProgrammeType
const MASTER = 'urn:code:degree-program-type:masters-degree' as DegreeProgrammeType

const SCIENCE: CodeAndName = { code: 'H50', name: 'Matemaattis-luonnontieteellinen tiedekunta' }
const LAW: CodeAndName = { code: 'H20', name: 'Oikeustieteellinen tiedekunta' }

const COMPUTER_SCIENCE: CodeAndName = { code: 'KH50_005', name: 'Tietojenkäsittelytieteen kandiohjelma' }
const MATHEMATICS: CodeAndName = { code: 'KH50_001', name: 'Matemaattisten tieteiden kandiohjelma' }
const LAW_BACHELOR: CodeAndName = { code: 'KH20_001', name: 'Oikeusnotaarin koulutusohjelma' }
const COMPUTER_SCIENCE_MASTER: CodeAndName = { code: 'MH50_009', name: 'Tietojenkäsittelytieteen maisteriohjelma' }

const SOFTWARE_TRACK: CodeAndName = { code: 'TKT-OHJ', name: 'Ohjelmistot' }

const toName = (name: string) => ({ fi: name, en: name, sv: name })

const createStudent = ({
  studentNumber,
  name,
  faculty,
  programme,
  studyTrack = null,
  degreeProgrammeType = BACHELOR,
  isBaMa = false,
  thesisCompleted = false,
}: {
  studentNumber: string
  name: string
  faculty: CodeAndName
  programme: CodeAndName
  studyTrack?: CodeAndName | null
  degreeProgrammeType?: DegreeProgrammeType
  isBaMa?: boolean
  thesisCompleted?: boolean
}): CloseToGraduationData => ({
  student: {
    studentNumber,
    name,
    sis_person_id: `hy-hlo-${studentNumber}`,
    email: `${studentNumber}@example.com`,
    phoneNumber: '+358 40 1234567',
    secondaryEmail: '',
    preferredLanguage: 'fi',
  },
  studyright: {
    startDate: new Date('2022-08-01'),
    semesterEnrollments: null,
    isBaMa,
  },
  thesisInfo: thesisCompleted
    ? { grade: '5', attainmentDate: new Date('2025-12-01'), courseCode: `${programme.code}-THESIS` }
    : null,
  programme: {
    code: programme.code,
    name: toName(programme.name),
    studyTrack: studyTrack ? { code: studyTrack.code, name: toName(studyTrack.name) } : null,
    startedAt: new Date('2022-08-01'),
    degreeProgrammeType,
  },
  faculty: { code: faculty.code, name: toName(faculty.name) },
  attainmentDates: {
    latestTotal: new Date('2026-01-15'),
    latestHops: new Date('2026-01-15'),
    earliestHops: new Date('2022-10-01'),
  },
  numberOfAbsentSemesters: 0,
  numberOfUsedSemesters: 7,
  curriculumPeriod: '2020-2023',
  credits: { hops: 150, all: 160 },
})

export const bachelorStudents = {
  computerScienceWithTrack: createStudent({
    studentNumber: '010000001',
    name: 'Testinen Teppo',
    faculty: SCIENCE,
    programme: COMPUTER_SCIENCE,
    studyTrack: SOFTWARE_TRACK,
    isBaMa: true,
    thesisCompleted: true,
  }),
  mathematics: createStudent({
    studentNumber: '010000002',
    name: 'Testinen Maija',
    faculty: SCIENCE,
    programme: MATHEMATICS,
  }),
  law: createStudent({
    studentNumber: '010000003',
    name: 'Testinen Liisa',
    faculty: LAW,
    programme: LAW_BACHELOR,
    thesisCompleted: true,
  }),
}

export const masterStudent = createStudent({
  studentNumber: '010000004',
  name: 'Testinen Matti',
  faculty: SCIENCE,
  programme: COMPUTER_SCIENCE_MASTER,
  degreeProgrammeType: MASTER,
})

export const closeToGraduationResponse: CloseToGraduationResBody = {
  bachelor: Object.values(bachelorStudents),
  masterAndLicentiate: [masterStudent],
  lastUpdated: '2026-03-01T10:00:00.000Z',
}

export const semestersResponse = {
  semesters: {
    '147': {
      semestercode: 147,
      name: toName('Kevät 2026'),
      startdate: '2026-01-01T00:00:00.000Z',
      enddate: '2026-07-31T23:59:59.000Z',
      yearcode: 77,
    },
  },
  years: {},
}

export const facultyNames = { science: SCIENCE.name, law: LAW.name }
export const programmeNames = { computerScience: COMPUTER_SCIENCE.name, mathematics: MATHEMATICS.name }
export const programmeCodes = { mathematics: MATHEMATICS.code, computerScienceMaster: COMPUTER_SCIENCE_MASTER.code }
