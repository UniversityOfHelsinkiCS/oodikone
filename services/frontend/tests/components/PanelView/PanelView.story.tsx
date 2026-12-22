import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'

import { PanelView } from '@/components/common/PanelView'
import { useLinkedTabs } from '@/hooks/tabs'
import { AppScaffold } from '../../AppScaffold'

const TabbedContent = () => {
  const [tab, setTab] = useLinkedTabs(['first', 'second'])
  return (
    <>
      <Tabs onChange={(_, value: number) => setTab(value)} value={tab}>
        <Tab label="First tab" />
        <Tab label="Second tab" />
      </Tabs>
      Credit statistics content, tab {tab}
    </>
  )
}

const PanelViewScenario = ({
  linkable,
  search,
  tall = false,
}: {
  linkable?: boolean
  search?: string
  tall?: boolean
}) => (
  <AppScaffold search={search}>
    {tall ? <div style={{ height: '150vh' }} /> : null}
    <PanelView
      linkable={linkable}
      panels={[
        { title: 'Credit statistics', content: <TabbedContent /> },
        null,
        {
          title: 'Students (12)',
          anchorId: 'students',
          content: tall ? <div style={{ height: '200vh' }}>Students content</div> : 'Students content',
        },
      ]}
    />
  </AppScaffold>
)

export const Default = () => <PanelViewScenario />

export const LinkedToStudents = () => <PanelViewScenario search="view=students" />

export const TallLinkedToStudents = () => <PanelViewScenario search="view=students" tall />

export const LinkedToSecondTab = () => <PanelViewScenario search="view=credit-statistics.second" />

export const LinkedWithYears = () => <PanelViewScenario search="years=2020&view=credit-statistics" />

export const NotLinkable = () => <PanelViewScenario linkable={false} search="view=students" />
