import Tab from '@mui/material/Tab'
import TableBody from '@mui/material/TableBody'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Tabs from '@mui/material/Tabs'
import { maxBy } from 'lodash-es'
import { useState } from 'react'

import { PercentageBar } from '@/components/common/PercentageBar'
import { StyledCell } from '@/components/common/StyledCell'
import { StyledTable } from '@/components/common/StyledTable'
import { useLanguage } from '@/components/LanguagePicker/useLanguage'
import { Loading } from '@/components/Loading'
import { ExternalCreditFilterToggle } from '@/components/PopulationComponents/CreditGainStats/ExternalCreditFilterToggle'
import { findCorrectProgramme } from '@/components/PopulationComponents/ProgrammeDist/util'
import { useSemesters } from '@/hooks/useSemesters'
import { useGetFacultiesQuery } from '@/redux/facultyStats'
import { FormattedStudent, Name } from '@oodikone/shared/types'

import type { CourseAttainmentsByStudent } from '@/components/CoursePopulation/util'
import {
  groupStudentsByCredits,
  StudentCredits,
} from '@/components/CoursePopulation/CoursePopulationCreditGainTable/util'

type CreditGainObj = Record<string, { credits: number; name: Name; students: StudentCredits[] }>

const filterHelpText = 'Rajaa opiskelijat kurssista saatujen opintopisteiden perusteella'

const FilterToggleCell = ({ studentNumbers }: { studentNumbers: string[] }) => (
  <StyledCell>
    <ExternalCreditFilterToggle helpText={filterHelpText} students={studentNumbers} />
  </StyledCell>
)

const PercentageCell = ({ amount, total }: { amount: number; total: number }) => (
  <StyledCell>{total ? <PercentageBar denominator={total} numerator={amount} /> : null}</StyledCell>
)

const PercentageHeaderCell = () => <StyledCell bold>Percentage of population</StyledCell>

const CreditGainRow = ({
  code,
  name,
  students,
  credits,
  totalStudents,
}: { code: string; totalStudents: number } & CreditGainObj[string]) => {
  const { getTextIn } = useLanguage()

  return (
    <TableRow>
      <FilterToggleCell studentNumbers={students.map(({ studentNumber }) => studentNumber)} />
      <StyledCell text>
        {code} - {getTextIn(name)}
      </StyledCell>
      <StyledCell text>{students.length}</StyledCell>
      <StyledCell text>{credits}</StyledCell>
      <PercentageCell amount={students.length} total={totalStudents} />
    </TableRow>
  )
}

const CreditsGainedTable = ({ students }: { students: StudentCredits[] }) => (
  <StyledTable showCellBorders sx={{ mt: 1 }}>
    <TableHead>
      <TableRow>
        <StyledCell width={1} /* width: 1, forces the cell to collapse */ />
        <StyledCell bold>Credits gained</StyledCell>
        <StyledCell bold>Students</StyledCell>
        <PercentageHeaderCell />
      </TableRow>
    </TableHead>
    <TableBody>
      {groupStudentsByCredits(students).map(({ credits, studentNumbers }) => (
        <TableRow key={credits}>
          <FilterToggleCell studentNumbers={studentNumbers} />
          <StyledCell text>{credits}</StyledCell>
          <StyledCell text>{studentNumbers.length}</StyledCell>
          <PercentageCell amount={studentNumbers.length} total={students.length} />
        </TableRow>
      ))}
      <TableRow>
        <StyledCell />
        <StyledCell bold>Total</StyledCell>
        <StyledCell bold>{students.length}</StyledCell>
        <StyledCell />
      </TableRow>
    </TableBody>
  </StyledTable>
)

const CreditGainTable = ({
  data,
  totalCredits,
  totalStudents,
  headerText,
}: {
  data: CreditGainObj
  totalCredits: number
  totalStudents: number
  headerText: string
}) => (
  <StyledTable showCellBorders sx={{ mt: 1 }}>
    <TableHead>
      <TableRow>
        <StyledCell width={1} /* width: 1, forces the cell to collapse */ />
        <StyledCell bold>{headerText}</StyledCell>
        <StyledCell bold>Students</StyledCell>
        <StyledCell bold>Credits</StyledCell>
        <PercentageHeaderCell />
      </TableRow>
    </TableHead>
    <TableBody>
      {Object.entries(data)
        .sort()
        .map(([code, values]) => (
          <CreditGainRow code={code} key={code} totalStudents={totalStudents} {...values} />
        ))}
      <TableRow>
        <StyledCell />
        <StyledCell bold>Total</StyledCell>
        <StyledCell bold>{totalStudents}</StyledCell>
        <StyledCell bold>{totalCredits}</StyledCell>
        <StyledCell />
      </TableRow>
    </TableBody>
  </StyledTable>
)

export const CoursePopulationCreditGainTable = ({
  students,
  courseAttainments,
  courseIds,
  from,
  to,
}: {
  students: FormattedStudent[]
  courseAttainments: CourseAttainmentsByStudent
  courseIds: string[]
  from: string
  to: string
}) => {
  const [tab, setTab] = useState(0)

  const { data: faculties } = useGetFacultiesQuery()
  const { semesters, currentSemester } = useSemesters()

  if (!faculties || !currentSemester) {
    return <Loading />
  }

  const programmeCredits: CreditGainObj = {}
  const facultyCredits: CreditGainObj = {}

  let totalCredits = 0
  let totalStudents = 0
  const allStudentCredits: StudentCredits[] = []

  students.forEach(student => {
    const programme = findCorrectProgramme(
      student,
      courseIds,
      semesters,
      new Date(from),
      new Date(to),
      currentSemester.semestercode
    )
    const faculty = faculties.find(faculty => faculty.code === programme.facultyCode) ?? {
      code: '00000',
      name: { en: 'No associated faculty', fi: 'Ei tiedekuntaa' },
    }

    const coursesBetween: { grade: string; value: number; credits: number }[] = []
    courseAttainments.get(student.studentNumber)?.forEach(course => {
      if (course.passed) {
        if (course.grade === 'Hyv.') {
          coursesBetween.push({ grade: course.grade, value: 1, credits: course.credits })
        } else {
          coursesBetween.push({ grade: course.grade, value: Number(course.grade), credits: course.credits })
        }
      }
    })

    const bestAttainmentByValue = maxBy(coursesBetween, course => course.value)

    if (bestAttainmentByValue) {
      programmeCredits[programme.code] ??= { name: programme.name, students: [], credits: 0 }
      facultyCredits[faculty.code] ??= { name: faculty.name, students: [], credits: 0 }

      const maxCredits = bestAttainmentByValue.credits
      const studentCredits = { studentNumber: student.studentNumber, credits: maxCredits }

      programmeCredits[programme.code].students.push(studentCredits)
      facultyCredits[faculty.code].students.push(studentCredits)
      allStudentCredits.push(studentCredits)
      programmeCredits[programme.code].credits += maxCredits
      facultyCredits[faculty.code].credits += maxCredits

      totalCredits += maxCredits
      totalStudents++
    }
  })

  const panes = [
    {
      label: 'By faculty',
      render: (
        <CreditGainTable
          data={facultyCredits}
          headerText="Faculty at the time of completion"
          totalCredits={totalCredits}
          totalStudents={totalStudents}
        />
      ),
    },
    {
      label: 'By programme',
      render: (
        <CreditGainTable
          data={programmeCredits}
          headerText="Programme at the time of completion"
          totalCredits={totalCredits}
          totalStudents={totalStudents}
        />
      ),
    },
    {
      label: 'By credits gained',
      render: <CreditsGainedTable students={allStudentCredits} />,
    },
  ]

  return (
    <>
      <Tabs onChange={(_, newTab) => setTab(newTab)} value={tab}>
        {panes.map(({ label }) => (
          <Tab key={label} label={label} />
        ))}
      </Tabs>
      {panes.at(tab)?.render ?? null}
    </>
  )
}
