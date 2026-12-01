import DeleteIcon from '@mui/icons-material/Delete'
import DownloadIcon from '@mui/icons-material/Download'
import RefreshIcon from '@mui/icons-material/Refresh'
import VisibilityIcon from '@mui/icons-material/Visibility'
import CircularProgress from '@mui/material/CircularProgress'
import IconButton from '@mui/material/IconButton'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'

import { fetchNewsletterPdf, type Newsletter } from '@/redux/newsletters'

const toPdfUrl = async (newsletter: Newsletter) => URL.createObjectURL(await fetchNewsletterPdf(newsletter.id))

const openPdf = async (newsletter: Newsletter) => {
  // Opened before the fetch so that the browser doesn't treat it as a pop-up
  const pdfWindow = window.open('', '_blank')
  const url = await toPdfUrl(newsletter)
  if (pdfWindow) pdfWindow.location.href = url
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

const downloadPdf = async (newsletter: Newsletter) => {
  const url = await toPdfUrl(newsletter)
  const link = document.createElement('a')
  link.href = url
  link.download = `${newsletter.title}.pdf`
  link.click()
  URL.revokeObjectURL(url)
}

const ProgrammeCodes = ({ codes }: { codes: string[] }) => {
  if (!codes.length) return null
  const [first, ...rest] = codes

  return (
    <Tooltip arrow title={<span style={{ whiteSpace: 'pre-line' }}>{codes.join('\n')}</span>}>
      <div style={{ display: 'inline-flex', alignItems: 'center', maxWidth: '100%' }}>
        <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{first}</span>
        {rest.length ? <span style={{ flexShrink: 0, paddingLeft: '0.25em' }}>+{rest.length}</span> : null}
      </div>
    </Tooltip>
  )
}

export const NewsletterList = ({
  newsletters,
  onDelete,
  onRegenerate,
  regeneratingId,
}: {
  newsletters: Newsletter[]
  onDelete: (id: number) => void
  onRegenerate: (newsletter: Newsletter) => void
  regeneratingId: number | null
}) => {
  if (!newsletters.length) return <Typography>No newsletters generated yet</Typography>

  const sorted = newsletters.toSorted((a, b) => new Date(b.generatedAt).getTime() - new Date(a.generatedAt).getTime())

  return (
    <Table size="small">
      <TableHead>
        <TableRow>
          <TableCell>Title</TableCell>
          <TableCell>Programmes</TableCell>
          <TableCell>Generated</TableCell>
          <TableCell align="right">Actions</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {sorted.map(newsletter => (
          <TableRow key={newsletter.id}>
            <TableCell>{newsletter.title}</TableCell>
            <TableCell sx={{ maxWidth: 200 }}>
              <ProgrammeCodes codes={newsletter.programmeCodes} />
            </TableCell>
            <TableCell>{new Date(newsletter.generatedAt).toLocaleString()}</TableCell>
            <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
              <Tooltip title="Open">
                <IconButton onClick={() => void openPdf(newsletter)} size="small">
                  <VisibilityIcon fontSize="small" />
                </IconButton>
              </Tooltip>
              <Tooltip title="Download">
                <IconButton onClick={() => void downloadPdf(newsletter)} size="small">
                  <DownloadIcon fontSize="small" />
                </IconButton>
              </Tooltip>
              <Tooltip title="Generate a new copy with current data">
                <span>
                  <IconButton disabled={regeneratingId !== null} onClick={() => onRegenerate(newsletter)} size="small">
                    {regeneratingId === newsletter.id ? (
                      <CircularProgress size={20} />
                    ) : (
                      <RefreshIcon fontSize="small" />
                    )}
                  </IconButton>
                </span>
              </Tooltip>
              <Tooltip title="Delete">
                <IconButton onClick={() => onDelete(newsletter.id)} size="small">
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
