import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogTitle from '@mui/material/DialogTitle'
import Stack from '@mui/material/Stack'
import { useState } from 'react'

import { PageLayout } from '@/components/common/PageLayout'
import { PageTitle } from '@/components/common/PageTitle'
import { Section } from '@/components/Section'
import { SegmentDimmer } from '@/components/SegmentDimmer'
import { useTitle } from '@/hooks/title'
import {
  useCreateNewsletterMutation,
  useDeleteNewsletterMutation,
  useGetNewslettersQuery,
  type Newsletter,
} from '@/redux/newsletters'
import { GenerateForm } from './GenerateForm'
import { NewsletterList } from './NewsletterList'

export const Newsletters = () => {
  useTitle('Newsletters')
  const { data: newsletters, isLoading } = useGetNewslettersQuery()
  const [createNewsletter, { isLoading: isGenerating, isError: generationFailed }] = useCreateNewsletterMutation()
  const [deleteNewsletter] = useDeleteNewsletterMutation()
  const [regenerateNewsletter, { isError: regenerationFailed }] = useCreateNewsletterMutation()
  const [regeneratingId, setRegeneratingId] = useState<number | null>(null)

  const handleRegenerate = ({ id, title, programmeCodes }: Newsletter) => {
    setRegeneratingId(id)
    void regenerateNewsletter({ title, programmeCodes })
      .unwrap()
      .catch(() => undefined)
      .finally(() => setRegeneratingId(null))
  }

  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null)

  const confirmDelete = () => {
    if (pendingDeleteId !== null) void deleteNewsletter(pendingDeleteId)
    setPendingDeleteId(null)
  }

  return (
    <PageLayout maxWidth="lg">
      <Dialog onClose={() => setPendingDeleteId(null)} open={pendingDeleteId !== null}>
        <DialogTitle>Delete this newsletter?</DialogTitle>
        <DialogActions>
          <Button onClick={() => setPendingDeleteId(null)}>Cancel</Button>
          <Button color="error" onClick={confirmDelete} variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>
      <PageTitle title="Newsletters" />
      <Stack spacing={3}>
        <Section title="Generate newsletter">
          <GenerateForm isGenerating={isGenerating} onGenerate={payload => void createNewsletter(payload)} />
          {generationFailed && (
            <Alert severity="error" sx={{ mt: 2 }}>
              Generating the newsletter failed
            </Alert>
          )}
        </Section>
        <Section title="Existing newsletters">
          {isLoading ? (
            <SegmentDimmer isLoading />
          ) : (
            <NewsletterList
              newsletters={newsletters ?? []}
              onDelete={setPendingDeleteId}
              onRegenerate={handleRegenerate}
              regeneratingId={regeneratingId}
            />
          )}
          {regenerationFailed && (
            <Alert severity="error" sx={{ mt: 2 }}>
              Regenerating the newsletter failed
            </Alert>
          )}
        </Section>
      </Stack>
    </PageLayout>
  )
}
