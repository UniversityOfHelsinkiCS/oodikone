import { Section } from '@/components/Section'
import { AppScaffold } from '../../AppScaffold'

export const Titled = () => (
  <AppScaffold>
    <Section cypress="test" title="Master students">
      Content
    </Section>
  </AppScaffold>
)

export const Untitled = () => (
  <AppScaffold>
    <Section cypress="test">Content</Section>
  </AppScaffold>
)
