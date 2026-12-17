import Alert from '@mui/material/Alert'
import Autocomplete from '@mui/material/Autocomplete'
import FormControlLabel from '@mui/material/FormControlLabel'
import Stack from '@mui/material/Stack'
import Switch from '@mui/material/Switch'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'

import { ToggleablePin } from '@/components/common/toggle/ToggleablePin'
import { InfoBox } from '@/components/InfoBox/InfoBoxWithTooltip'
import { useLanguage } from '@/components/LanguagePicker/useLanguage'
import { useDegreeProgrammeTypes } from '@/hooks/degreeProgrammeTypes'

import { useGetStudyProgrammePinsQuery } from '@/redux/studyProgrammePins'
import { PopulationSearchProgramme, ProgrammeSearchTab } from '@/types/populationSearch'
import { createPinnedFirstComparator } from '@/util/comparator'
import { isNewProgramme } from '@/util/studyProgramme'
import { useProgrammesByTab } from '@/components/PopulationSearch/useProgrammesByTab'

type StudyProgrammeSelectorProps = {
  tab: ProgrammeSearchTab
  programme: PopulationSearchProgramme | null
  filterProgrammes: boolean
  showBachelorAndMaster: boolean
  setShowBachelorAndMaster: React.Dispatch<React.SetStateAction<boolean>>
  handleChange: (newProgramme: PopulationSearchProgramme | null) => void
}

export const DegreeProgrammeSelector = ({
  tab,
  programme,
  filterProgrammes,
  showBachelorAndMaster,
  setShowBachelorAndMaster,
  handleChange,
}: StudyProgrammeSelectorProps) => {
  const { degreeProgrammes, nonDegreeEducations, isLoading } = useProgrammesByTab()
  const { data: degreeProgrammePins } = useGetStudyProgrammePinsQuery()
  const degreeProgrammeType = useDegreeProgrammeTypes([programme?.code ?? ''])

  const { getTextIn } = useLanguage()

  const pinnedProgrammes = degreeProgrammePins?.studyProgrammes ?? []

  const bachelorOrMasterProgrammeIsSelected = programme
    ? ['urn:code:degree-program-type:bachelors-degree', 'urn:code:degree-program-type:masters-degree'].includes(
        degreeProgrammeType[programme.code] ?? ''
      )
    : false

  const programmesOfTab =
    tab === 'nonDegreeEducations'
      ? nonDegreeEducations
      : degreeProgrammes.filter(programme => !filterProgrammes || isNewProgramme(programme.code))

  const pinnedFirstComparator = createPinnedFirstComparator(pinnedProgrammes)
  const noProgrammeRights = degreeProgrammes.length === 0 && nonDegreeEducations.length === 0

  const programmeOptions: PopulationSearchProgramme[] = !isLoading
    ? programmesOfTab
        .map(({ code, name }) => ({
          code,
          name: getTextIn(name),
          pinned: pinnedProgrammes.includes(code),
        }))
        .sort(pinnedFirstComparator)
    : []

  const bachelorAndMasterInfoTooltip = `If you choose a Bachelor's programme, toggling 'Show
Bachelor + Master' on will also show information about the students' master's studies. If you
choose a Master's programme, you can see information about the students' bachelor's studies.
#### This feature is experimental and might still change`

  if (noProgrammeRights && !isLoading) {
    return (
      <Alert severity="warning">
        You have no rights to access any data. If you should have access please contact grp-toska@helsinki.fi
      </Alert>
    )
  }

  return (
    <Stack data-cy="population-programme-selector-parent" direction="row" spacing={2}>
      <Autocomplete
        autoComplete
        autoHighlight
        clearOnEscape
        disablePortal
        fullWidth
        getOptionLabel={opt => `${opt.name} - ${opt.code}`}
        onChange={(_, value) => handleChange(value)}
        options={programmeOptions}
        renderInput={params => (
          <TextField
            {...params}
            data-cy="population-programme-selector"
            placeholder={tab === 'nonDegreeEducations' ? 'Select non-degree education' : 'Select degree programme'}
            sx={{ p: 0, border: 'none' }}
          />
        )}
        renderOption={(props, option) => {
          const { key, ...optionProps } = props
          return (
            <Stack component="li" direction="row" key={key} spacing={2} sx={{ width: '100%' }} {...optionProps}>
              <ToggleablePin programme={option} />
              <Typography sx={{ flex: 1, p: 0.4 }}>{option.name}</Typography>
              <Typography alignSelf="flex-end" fontWeight="ligth" sx={{ ml: 2 }} variant="body2">
                {option.code}
              </Typography>
            </Stack>
          )
        }}
        value={programme}
      />
      {tab === 'degreeProgrammes' ? (
        <FormControlLabel
          control={
            <Switch
              checked={showBachelorAndMaster}
              disabled={!bachelorOrMasterProgrammeIsSelected}
              onChange={() => setShowBachelorAndMaster(prev => !prev)}
            />
          }
          label={
            <Stack direction="row" spacing={1}>
              <Typography sx={{ whiteSpace: 'nowrap' }}>Show Bachelor & Master</Typography>
              <InfoBox content={bachelorAndMasterInfoTooltip} mini />
            </Stack>
          }
        />
      ) : null}
    </Stack>
  )
}
