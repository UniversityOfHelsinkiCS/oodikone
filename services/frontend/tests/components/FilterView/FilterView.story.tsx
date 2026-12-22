import { FilterView } from '@/components/FilterView'
import { ageFilter } from '@/components/FilterView/filters/age'
import type { GenericFilter } from '@/components/FilterView/filters/createFilter'
import { genderFilter } from '@/components/FilterView/filters/gender'
import { hetuFilter } from '@/components/FilterView/filters/hetu'
import type { FormattedStudent } from '@oodikone/shared/types'
import { AppScaffold } from '../../AppScaffold'

const student = (
  studentNumber: string,
  gender_code: string,
  birthdate: string,
  hasPersonalIdentityCode: boolean
): FormattedStudent =>
  ({ studentNumber, gender_code, birthdate, hasPersonalIdentityCode }) as unknown as FormattedStudent

// Ages on 2026-06-15: 26, 31, 26, 36, 22 and 41
const students = [
  student('001', '2', '2000-01-01', true),
  student('002', '2', '1995-01-01', false),
  student('003', '1', '2000-01-01', true),
  student('004', '1', '1990-01-01', true),
  student('005', '3', '2004-01-01', false),
  student('006', '0', '1985-01-01', true),
]

const filters: GenericFilter[] = [genderFilter(), ageFilter(), hetuFilter()]

export const AllFilters = () => (
  <AppScaffold>
    <FilterView coursestatistics={undefined} filters={filters} initialOptions={{}} students={students}>
      {filteredStudents => (
        <ul data-cy="filtered-student-numbers">
          {filteredStudents.map(({ studentNumber }) => (
            <li key={studentNumber}>{studentNumber}</li>
          ))}
        </ul>
      )}
    </FilterView>
  </AppScaffold>
)
