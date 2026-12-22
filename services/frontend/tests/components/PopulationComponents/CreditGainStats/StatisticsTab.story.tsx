import { StatisticsTab } from '@/components/PopulationComponents/CreditGainStats/StatisticsTab'
import type { FormattedStudent } from '@oodikone/shared/types'

const programme = 'KH50_001'
const PASSED = 4
const APPROVED = 9
const FAILED = 10

type Credit = { credits: number; credittypecode?: number; isStudyModuleCredit?: boolean }

const student = (admissionType: string | null, credits: Credit[]): FormattedStudent =>
  ({
    courses: credits.map(({ credits, credittypecode = PASSED, isStudyModuleCredit = false }) => ({
      credits,
      credittypecode,
      isStudyModuleCredit,
    })),
    studyRights: [{ admissionType, cancelled: false, studyRightElements: [{ code: programme }] }],
  }) as unknown as FormattedStudent

const students = [
  student('Todistusvalinta', [{ credits: 60 }]),
  student('Todistusvalinta', [{ credits: 150 }]),
  student(null, [{ credits: 100 }]),
  student('Muu', [{ credits: 200 }]),
  student('Avoin väylä', [
    { credits: 250 },
    { credits: 50, credittypecode: APPROVED },
    { credits: 40, credittypecode: FAILED },
    { credits: 180, isStudyModuleCredit: true },
  ]),
]

export const WholePopulation = () => <StatisticsTab filteredStudents={students} programme={programme} />

export const WithoutAdmissionTypes = () => (
  <StatisticsTab
    filteredStudents={[student(null, [{ credits: 10 }]), student(null, [{ credits: 20 }])]}
    programme={programme}
  />
)

export const EmptyPopulation = () => <StatisticsTab filteredStudents={[]} programme={programme} />
