import TableBody from '@mui/material/TableBody'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'

import { languageAbbreviations } from '@/common'
import { PercentageBar } from '@/components/common/PercentageBar'
import { StyledCell } from '@/components/common/StyledCell'
import { StyledTable } from '@/components/common/StyledTable'
import type { CourseAttainmentsByStudent } from '@/components/CoursePopulation/util'
import type { FormattedStudent } from '@oodikone/shared/types'

export const CoursePopulationLanguageDist = ({
  students,
  courseAttainments,
}: {
  students: FormattedStudent[]
  courseAttainments: CourseAttainmentsByStudent
}) => {
  const languages: Record<string, number> = {}

  students.forEach(student => {
    const filteredCourse = (courseAttainments.get(student.studentNumber) ?? [])
      .toSorted((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .find(({ language }) => !!language)

    if (filteredCourse) {
      languages[filteredCourse.language] ??= 0
      languages[filteredCourse.language] += 1
    }
  })

  const total = Object.values(languages).reduce((acc, cur) => acc + cur, 0)
  if (total === 0) return <Typography sx={{ m: 1 }}>No data available</Typography>

  return (
    <StyledTable showCellBorders>
      <TableHead>
        <TableRow>
          <StyledCell bold>Languages</StyledCell>
          <StyledCell>
            <Typography fontWeight="bold">Language distribution</Typography>
            <Typography fontWeight="light">(n = {total})</Typography>
          </StyledCell>
          <StyledCell bold>Percentage of population</StyledCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {Object.entries(languages).map(([language, count]) => (
          <TableRow key={`language-table-row-${language}`}>
            <StyledCell text>{languageAbbreviations[language] ?? language}</StyledCell>
            <StyledCell text>{count}</StyledCell>
            <StyledCell>
              <PercentageBar denominator={total} numerator={count} />
            </StyledCell>
          </TableRow>
        ))}
      </TableBody>
    </StyledTable>
  )
}
