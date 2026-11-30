import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import { SxProps, Theme } from '@mui/material/styles'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'

import { Fragment, ReactNode, useState } from 'react'

import { BasicCell } from '@/components/common/StartingYearStatsTable/BasicCell'
import { OtherCountriesCell } from '@/components/common/StartingYearStatsTable/OtherCountriesCell'
import { getCellKey, getRowKey, shouldBeHidden } from '@/components/common/StartingYearStatsTable/util'
import { StyledTable } from '@/components/common/StyledTable'
import { InfoBox } from '@/components/InfoBox/InfoBoxWithTooltip'
import { KeyboardArrowDownIcon, KeyboardArrowRightIcon, OpenInNewIcon } from '@/theme'
import { Link } from 'react-router'
import Tooltip from '@mui/material/Tooltip'
import { useGetAuthorizedUserQuery } from '@/redux/auth'
import { getFullStudyProgrammeRights } from '@/util/access'

type StatsTableRow = {
  key: string
  /** Content of the first cell, e.g. year or programme name with a population link */
  label: ReactNode
  /** Stats of the row without the label column */
  values: (string | number)[]
  /** Shown as a tooltip on the "Other" citizenship cell */
  otherCountries?: Record<string, number> | null
  sx?: SxProps<Theme>
}

export type StatsTableGroup = StatsTableRow & { children: StatsTableRow[] }

const LEADING_COLUMN_COUNT = 3
const GENDER_COLUMN_COUNT = 3
const CITIZENSHIP_COLUMN_COUNT = 2

const getCurrentStatusColumnCount = (titles: string[]) =>
  titles.length - LEADING_COLUMN_COUNT - GENDER_COLUMN_COUNT - CITIZENSHIP_COLUMN_COUNT

const ValueCells = ({ row, showPercentages }: { row: StatsTableRow; showPercentages: boolean }) => {
  return row.values.map((value, index) => {
    if (shouldBeHidden(showPercentages, value)) {
      return null
    }
    // The second to last value is the count of students from other countries
    if (index === row.values.length - 2) {
      return (
        <OtherCountriesCell
          countries={row.otherCountries}
          key={getCellKey(`${row.key}-other-country`, index)}
          value={value}
        />
      )
    }
    return <BasicCell key={getCellKey(`${row.key}-basic`, index)} value={value} />
  })
}

type CloseToGraduationLinkTarget = { variant: 'programme' | 'faculty'; codes: string[]; studyTrack?: string | null }

const getCloseToGraduationSearch = ({ variant, codes, studyTrack }: CloseToGraduationLinkTarget) => {
  const params = new URLSearchParams(codes.filter(Boolean).map(code => [variant, code]))
  if (studyTrack) params.append('studytrack', studyTrack)
  return `?${params.toString()}`
}

export const citizenshipDefaultInfo =
  "Hover over the 'Other' cell to see which citizenships the students have. Students with a Finnish and 'Other' citizenship are counted in both categories."

export const StartingYearStatsTable = ({
  citizenshipInfo = citizenshipDefaultInfo,
  cypress,
  groups,
  showPercentages,
  titles,
  meta,
}: {
  citizenshipInfo?: string
  cypress: string
  groups: StatsTableGroup[]
  showPercentages: boolean
  titles: string[]
  /** Props for /close-to-graduation routing */
  meta: CloseToGraduationLinkTarget
}) => {
  'use memo'
  const { roles, programmeRights } = useGetAuthorizedUserQuery()
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({})
  const percentageMultiplier = showPercentages ? 2 : 1

  const toggleGroup = (key: string) => {
    setExpandedGroups(prev => ({ ...prev, [key]: !prev[key] }))
  }

  return (
    <TableContainer>
      <StyledTable data-cy={cypress} showCellBorders slimBody>
        <TableHead>
          <TableRow>
            <TableCell colSpan={!showPercentages ? 3 : 4} />
            <TableCell colSpan={getCurrentStatusColumnCount(titles) * percentageMultiplier}>Current status</TableCell>
            <TableCell colSpan={GENDER_COLUMN_COUNT * percentageMultiplier}>Gender</TableCell>
            <TableCell colSpan={CITIZENSHIP_COLUMN_COUNT * percentageMultiplier}>
              <Stack alignItems="center" direction="row" gap={1}>
                Citizenships
                <InfoBox content={citizenshipInfo} mini />
              </Stack>
            </TableCell>
          </TableRow>
          <TableRow>
            {titles.map((title, index) => (
              <TableCell
                align="center"
                colSpan={index === 0 || index === 1 || !showPercentages ? 1 : 2}
                key={getRowKey(title, index)}
                sx={{ px: '12px' }}
              >
                {title === 'Close to graduation' &&
                (roles?.some(userRole => ['studyGuidanceGroups', 'fullSisuAccess', 'admin'].includes(userRole)) ||
                  getFullStudyProgrammeRights(programmeRights).length > 0) ? (
                  <Stack alignItems="center" direction="row" justifyContent="center">
                    {title}
                    <Tooltip title="View students close to graduation">
                      <IconButton
                        aria-label="View students close to graduation"
                        component={Link}
                        size="small"
                        to={{ pathname: '/close-to-graduation', search: getCloseToGraduationSearch(meta) }}
                      >
                        <OpenInNewIcon fontSize="inherit" />
                      </IconButton>
                    </Tooltip>
                  </Stack>
                ) : (
                  title
                )}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {groups.map(group => (
            <Fragment key={getRowKey(group.key, 0)}>
              <TableRow sx={group.sx}>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>
                  <Stack alignItems="center" direction="row">
                    {group.children.length > 0 && (
                      <IconButton
                        data-cy="show-study-tracks-button"
                        onClick={() => toggleGroup(group.key)}
                        size="small"
                      >
                        {expandedGroups[group.key] ? <KeyboardArrowDownIcon /> : <KeyboardArrowRightIcon />}
                      </IconButton>
                    )}
                    {group.label}
                  </Stack>
                </TableCell>
                <ValueCells row={group} showPercentages={showPercentages} />
              </TableRow>
              {expandedGroups[group.key]
                ? group.children.map(row => (
                    <TableRow key={getRowKey(`${group.key}-${row.key}`, 1)} sx={row.sx}>
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                        {row.label}
                      </TableCell>
                      <ValueCells row={row} showPercentages={showPercentages} />
                    </TableRow>
                  ))
                : null}
            </Fragment>
          ))}
        </TableBody>
      </StyledTable>
    </TableContainer>
  )
}
