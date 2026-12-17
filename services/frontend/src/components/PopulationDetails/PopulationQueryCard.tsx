import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import { PopulationQuery } from '@/types/populationSearch'
import { useGetAuthorizedUserQuery } from '@/redux/auth'

type PopulationQueryCardProps = {
  query: PopulationQuery
  populationTags: Map<string, string>
}

const StatusWord = ({ included }: { included: boolean }) =>
  included ? (
    <Box component="span" sx={{ color: 'text.primary', fontWeight: 'bold' }}>
      Includes
    </Box>
  ) : (
    'Excludes'
  )

export const PopulationQueryCard = ({ query, populationTags }: PopulationQueryCardProps) => {
  const { studentStatuses, tag } = query
  const { fullAccessToStudentData, programmeRights } = useGetAuthorizedUserQuery()
  const tagName = populationTags.get(tag!)

  const hasRightsToProgramme =
    fullAccessToStudentData || programmeRights.some(p => p.code === query.programme && !p.limited)

  return (
    <Box data-cy="PopulationQueryCard" sx={{ my: '2em', mx: '1em' }}>
      <Card sx={{ height: 'fit-content', p: '0.2em' }} variant="outlined">
        <CardContent>
          <Typography sx={{ fontWeight: 'bold' }} variant="subtitle1">
            Result details
          </Typography>
          {!hasRightsToProgramme && (
            <Typography sx={{ color: 'text.secondary' }}>Using obfuscated data, some features are limited</Typography>
          )}
          {!!tag && (
            <Typography sx={{ fontWeight: '500' }}>
              {tagName ? `Tagged with: ${tagName}` : `Invalid tag id: ${tag}`}
            </Typography>
          )}
          <Typography sx={{ color: 'text.secondary' }}>
            <StatusWord included={!!studentStatuses?.includes('EXCHANGE')} /> exchange students
          </Typography>
          <Typography sx={{ color: 'text.secondary' }}>
            <StatusWord included={!!studentStatuses?.includes('NONDEGREE')} /> students with non-degree study right
          </Typography>
          <Typography sx={{ color: 'text.secondary' }}>
            <StatusWord included={!!studentStatuses?.includes('TRANSFERRED')} /> students who have transferred out of
            this programme
          </Typography>
        </CardContent>
      </Card>
    </Box>
  )
}
