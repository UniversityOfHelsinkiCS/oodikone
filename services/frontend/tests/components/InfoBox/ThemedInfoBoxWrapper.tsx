import { ExpandingInfoBox } from '@/components/InfoBox/ExpandingInfoBox'

export const ThemedInfoBoxWrapper = () => (
  <ExpandingInfoBox content={theme => `Primary colour is ${theme.palette.primary.main}`} cypress="themed" />
)
