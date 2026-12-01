import Autocomplete from '@mui/material/Autocomplete'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import { useState } from 'react'

import { useLanguage } from '@/components/LanguagePicker/useLanguage'
import { useGetFacultiesQuery } from '@/redux/facultyStats'
import { useGetFacultyProgrammeCodesQuery } from '@/redux/newsletters'
import { DegreeProgrammeType } from '@oodikone/shared/types'

export type ProgrammeOption = { code: string; label: string; degreeProgrammeType: DegreeProgrammeType | null }

const degreeLevelLabels: Record<DegreeProgrammeType, string> = {
  [DegreeProgrammeType.BACHELOR]: "Bachelor's",
  [DegreeProgrammeType.MASTER]: "Master's",
  [DegreeProgrammeType.LICENTIATE]: 'Licentiate',
  [DegreeProgrammeType.DOCTOR]: 'Doctoral',
  [DegreeProgrammeType.POSTGRADUATE_PROFESSIONAL]: 'Postgraduate professional',
}

const degreeLevels = Object.values(DegreeProgrammeType)

export const BulkProgrammeAdd = ({
  programmeOptions,
  onAdd,
}: {
  programmeOptions: ProgrammeOption[]
  onAdd: (programmes: ProgrammeOption[]) => void
}) => {
  const { getTextIn } = useLanguage()
  const { data: faculties = [], isLoading: facultiesLoading } = useGetFacultiesQuery()
  const [facultyCode, setFacultyCode] = useState<string | null>(null)
  const [selectedDegreeLevels, setSelectedDegreeLevels] = useState<DegreeProgrammeType[]>([])
  const { data: facultyProgrammeCodes, isFetching: facultyProgrammesLoading } = useGetFacultyProgrammeCodesQuery(
    facultyCode ?? '',
    { skip: !facultyCode }
  )

  const matchingProgrammes = programmeOptions.filter(
    programme =>
      (!facultyCode || facultyProgrammeCodes?.includes(programme.code)) &&
      (!selectedDegreeLevels.length ||
        (programme.degreeProgrammeType !== null && selectedDegreeLevels.includes(programme.degreeProgrammeType)))
  )
  const hasFilter = facultyCode !== null || selectedDegreeLevels.length > 0
  const canAdd = hasFilter && !facultyProgrammesLoading && matchingProgrammes.length > 0

  return (
    <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
      <Autocomplete
        getOptionLabel={faculty => `${getTextIn(faculty.name)} (${faculty.code})`}
        loading={facultiesLoading}
        onChange={(_event, faculty) => setFacultyCode(faculty?.code ?? null)}
        options={faculties}
        renderInput={params => <TextField {...params} label="Faculty" size="small" />}
        sx={{ flex: 2 }}
        value={faculties.find(({ code }) => code === facultyCode) ?? null}
      />
      <Autocomplete
        disableCloseOnSelect
        getOptionLabel={level => degreeLevelLabels[level]}
        multiple
        onChange={(_event, levels) => setSelectedDegreeLevels(levels)}
        options={degreeLevels}
        renderInput={params => <TextField {...params} label="Degree levels" size="small" />}
        sx={{ flex: 1 }}
        value={selectedDegreeLevels}
      />
      <Button
        disabled={!canAdd}
        loading={facultyProgrammesLoading}
        onClick={() => onAdd(matchingProgrammes)}
        sx={{ whiteSpace: 'nowrap' }}
        variant="outlined"
      >
        {hasFilter ? `Add ${matchingProgrammes.length} programmes` : 'Add programmes'}
      </Button>
    </Stack>
  )
}
