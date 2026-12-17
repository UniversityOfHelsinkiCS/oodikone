import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import Typography from '@mui/material/Typography'

import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router'

import { FilterOldProgrammesToggle } from '@/components/common/FilterOldProgrammesToggle'
import { SearchHistory } from '@/components/common/SearchHistory'
import { DegreeProgrammeSelector } from '@/components/PopulationSearch/DegreeProgrammeSelector'
import { EnrollmentDateSelector } from '@/components/PopulationSearch/EnrollmentDateSelector'
import { StudyTrackSelector } from '@/components/PopulationSearch/StudyTrackSelector'
import { useProgrammesByTab } from '@/components/PopulationSearch/useProgrammesByTab'
import { useSearchHistory } from '@/hooks/searchHistory'
import { useGetAuthorizedUserQuery } from '@/redux/auth'
import { useGetStudyTracksQuery } from '@/redux/studyProgramme'
import type {
  PopulationSearchProgramme,
  PopulationSearchStudyTrack,
  ProgrammeSearchTab,
  PopulationQuery,
  Semester,
  StudentStatus,
} from '@/types/populationSearch'
import { queryParamsToString } from '@/util/queryparams'

const getDefaultYear = () => {
  const date = new Date()
  return date.getMonth() < 7 ? date.getFullYear() - 1 : date.getFullYear()
}

const Subtitle = ({ text, disabled = false }) => (
  <Typography color={disabled ? 'textDisabled' : 'inherit'} fontWeight="bold" sx={{ mb: '1em' }} variant="subtitle1">
    {text}
  </Typography>
)

export const PopulationSearchForm = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { fullAccessToStudentData } = useGetAuthorizedUserQuery()

  const [year, setYear] = useState(getDefaultYear())
  const [programmeTab, setProgrammeTab] = useState<ProgrammeSearchTab>('degreeProgrammes')
  const [programme, setProgramme] = useState<PopulationSearchProgramme | null>(null)
  const [studyTrack, setStudyTrack] = useState<PopulationSearchStudyTrack | null>(null)
  const [semesters, _setSemesters] = useState<Semester[]>(['FALL', 'SPRING'])
  const [showBachelorAndMaster, setShowBachelorAndMaster] = useState(false)
  const [filterProgrammes, setFilterProgrammes] = useState<boolean>(fullAccessToStudentData)
  const [searchHistory, addItemToSearchHistory, updateItemInSearchHistory] = useSearchHistory('populationSearch', 8)

  const { nonDegreeEducations } = useProgrammesByTab()
  const showNonDegreeTab = nonDegreeEducations.length > 0
  const isNonDegreeTab = programmeTab === 'nonDegreeEducations'

  const { data: studyTracks = {}, isLoading } = useGetStudyTracksQuery(
    { id: programme?.code ?? '' },
    { skip: !programme || isNonDegreeTab }
  )

  const studyTracksAvailable = Object.values(studyTracks).length > 1 && !isLoading && !!programme
  const studentStatuses: StudentStatus[] = isNonDegreeTab ? ['EXCHANGE', 'NONDEGREE'] : []

  const handleProgrammeChange = (newProgramme: PopulationSearchProgramme | null) => {
    setProgramme(newProgramme ?? null)
    setStudyTrack(null)
  }

  const handleProgrammeTabChange = (newTab: ProgrammeSearchTab) => {
    setProgrammeTab(newTab)
    handleProgrammeChange(null)
    setShowBachelorAndMaster(false)
  }

  const buildQueryFromState = (): PopulationQuery => {
    const [primaryProgramme, combinedProgramme] = programme?.code?.split('+') ?? []
    return {
      programme: primaryProgramme,
      ...(!!combinedProgramme && { combinedProgramme }),
      ...(!!studyTrack?.code && { studyTrack: studyTrack?.code }),
      ...(studentStatuses.length > 0 && { studentStatuses }),
      years: [year],
      semesters,
      showBachelorAndMaster,
    }
  }

  const pushQueryToUrl = (params?: PopulationQuery) => {
    const searchString = queryParamsToString(params ?? buildQueryFromState())
    void navigate({ search: searchString })
  }

  const getSearchHistoryTextFromQuery = () => {
    const programmeText = programme ? `${programme.name}, ${programme.code}` : null
    const studyTrackText = studyTrack ? `${studyTrack.name}, ${studyTrack.code}` : null
    const timeText = `${semesters.join(', ')}/${year}-${year + 1}`

    const studentStatusesText =
      studentStatuses.length > 0
        ? `includes ${studentStatuses.map(status => status.toLowerCase()).join(', ')} students`
        : null

    return [programmeText, studyTrackText, timeText, studentStatusesText].filter(Boolean).join(' - ')
  }

  const handleSubmit = () => {
    const query = buildQueryFromState()
    addItemToSearchHistory({
      text: getSearchHistoryTextFromQuery(),
      params: query,
    })

    pushQueryToUrl(query)
  }

  if (location.search !== '') {
    return null
  }

  return (
    <Stack spacing={3}>
      <Box>
        <Subtitle text="Class of" />
        <Stack direction="row" spacing={2}>
          <EnrollmentDateSelector setYear={setYear} year={year} />
          {fullAccessToStudentData && programmeTab === 'degreeProgrammes' ? (
            <FilterOldProgrammesToggle checked={filterProgrammes} onChange={() => setFilterProgrammes(prev => !prev)} />
          ) : null}
        </Stack>
      </Box>
      <Box>
        {showNonDegreeTab ? (
          <Tabs
            data-cy="population-programme-tabs"
            onChange={(_event, newTab: ProgrammeSearchTab) => handleProgrammeTabChange(newTab)}
            sx={{ mb: 2 }}
            value={programmeTab}
          >
            <Tab data-cy="degree-programmes-tab" label="Degree programmes" value="degreeProgrammes" />
            <Tab data-cy="non-degree-educations-tab" label="Non-degree educations" value="nonDegreeEducations" />
          </Tabs>
        ) : (
          <Subtitle text="Degree programme" />
        )}
        <DegreeProgrammeSelector
          filterProgrammes={filterProgrammes}
          handleChange={handleProgrammeChange}
          programme={programme}
          setShowBachelorAndMaster={setShowBachelorAndMaster}
          showBachelorAndMaster={showBachelorAndMaster}
          tab={programmeTab}
        />
      </Box>
      {isNonDegreeTab ? null : (
        <Box data-cy="population-studytrack-selector-parent">
          <Subtitle disabled={!studyTracksAvailable} text="Study track (optional)" />
          <StudyTrackSelector
            programmeCode={programme?.code}
            setStudyTrack={setStudyTrack}
            studyTrack={studyTrack}
            studyTracks={studyTracks}
            studyTracksAvailable={studyTracksAvailable}
          />
        </Box>
      )}
      <Button disabled={!programme} onClick={handleSubmit} size="large" sx={{ maxWidth: '14em' }} variant="contained">
        See class
      </Button>
      <SearchHistory handleSearch={pushQueryToUrl} items={searchHistory} updateItem={updateItemInSearchHistory} />
    </Stack>
  )
}
