import { StudentNameVisibilityToggle } from '@/components/common/StudentNameVisibilityToggle'
import { StudentSearch } from '@/pages/Students/StudentSearch'
import { AppScaffold } from '../../AppScaffold'

export const Default = () => (
  <AppScaffold>
    <StudentNameVisibilityToggle />
    <StudentSearch />
  </AppScaffold>
)
