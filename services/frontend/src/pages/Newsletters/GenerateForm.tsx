import Autocomplete from '@mui/material/Autocomplete'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import { useMemo, useState } from 'react'

import { useLanguage } from '@/components/LanguagePicker/useLanguage'
import { useGetProgrammesQuery } from '@/redux/populations'
import type { NewsletterPayload } from '@/redux/newsletters'
import { BulkProgrammeAdd, type ProgrammeOption } from './BulkProgrammeAdd'

export const GenerateForm = ({
  isGenerating,
  onGenerate,
}: {
  isGenerating: boolean
  onGenerate: (payload: NewsletterPayload) => void
}) => {
  const { getTextIn } = useLanguage()
  const { data: programmes, isLoading: programmesLoading } = useGetProgrammesQuery()
  const [title, setTitle] = useState('')
  const [selectedProgrammes, setSelectedProgrammes] = useState<ProgrammeOption[]>([])

  const programmeOptions = useMemo<ProgrammeOption[]>(
    () =>
      Object.values(programmes?.allProgrammes ?? {}).map(programme => ({
        code: programme.code,
        label: `${getTextIn(programme.name)} (${programme.code})`,
        degreeProgrammeType: programme.degreeProgrammeType,
      })),
    [programmes, getTextIn]
  )

  const canSubmit = title.trim().length > 0 && selectedProgrammes.length > 0 && !isGenerating

  const addProgrammes = (programmes: ProgrammeOption[]) =>
    setSelectedProgrammes(selected => {
      const selectedCodes = new Set(selected.map(({ code }) => code))
      return [...selected, ...programmes.filter(({ code }) => !selectedCodes.has(code))]
    })

  const handleSubmit = () => {
    onGenerate({ title: title.trim(), programmeCodes: selectedProgrammes.map(({ code }) => code) })
    setTitle('')
    setSelectedProgrammes([])
  }

  return (
    <Stack spacing={2}>
      <TextField label="Title" onChange={event => setTitle(event.target.value)} size="small" value={title} />
      <Autocomplete
        disableCloseOnSelect
        isOptionEqualToValue={(option, value) => option.code === value.code}
        loading={programmesLoading}
        multiple
        onChange={(_event, value) => setSelectedProgrammes(value)}
        options={programmeOptions}
        renderInput={params => <TextField {...params} label="Programmes" size="small" />}
        value={selectedProgrammes}
      />
      <BulkProgrammeAdd onAdd={addProgrammes} programmeOptions={programmeOptions} />
      <Stack direction="row">
        <Button disabled={!canSubmit} loading={isGenerating} onClick={handleSubmit} variant="contained">
          Generate
        </Button>
      </Stack>
    </Stack>
  )
}
