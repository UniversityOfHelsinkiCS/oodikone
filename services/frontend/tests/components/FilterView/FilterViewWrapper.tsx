import { FilterView } from '@/components/FilterView'
import { ageFilter } from '@/components/FilterView/filters/age'
import type { GenericFilter } from '@/components/FilterView/filters/createFilter'
import { genderFilter } from '@/components/FilterView/filters/gender'
import { hetuFilter } from '@/components/FilterView/filters/hetu'
import type { FormattedStudent } from '@oodikone/shared/types'
import { ReduxWrapper } from '../../ReduxWrapper'

const filters: GenericFilter[] = [genderFilter(), ageFilter(), hetuFilter()]

export const FilterViewWrapper = ({ students }: { students: FormattedStudent[] }) => (
  <ReduxWrapper
    component={
      <FilterView coursestatistics={undefined} filters={filters} initialOptions={{}} students={students}>
        {filteredStudents => (
          <ul data-cy="filtered-student-numbers">
            {filteredStudents.map(({ studentNumber }) => (
              <li key={studentNumber}>{studentNumber}</li>
            ))}
          </ul>
        )}
      </FilterView>
    }
  />
)
