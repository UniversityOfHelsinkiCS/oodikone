import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'

import { useState } from 'react'
import { useNavigate } from 'react-router'

import { SearchHistory } from '@/components/common/SearchHistory'
import { useStatusNotification } from '@/components/StatusNotification/Context'
import type { SearchValues } from '@/pages/CompletedCoursesSearch'
import {
  useCreateCompletedCoursesSearchMutation,
  useDeleteCompletedCoursesSearchMutation,
  useGetSavedCompletedCoursesSearchesQuery,
  useUpdateCompletedCoursesSearchMutation,
} from '@/redux/completedCoursesSearch'
import { DeleteIcon, SaveIcon, SendIcon } from '@/theme'

const SEARCH_PATH = '/completedcoursessearch'

const parseList = (input: string) =>
  input
    .split(/[;\s,]+/)
    .map(item => item.trim())
    .filter(item => item !== '')

const parseStudentNumbers = (input: string) =>
  parseList(input).map(studentNumber => (!studentNumber.startsWith('0') ? `0${studentNumber}` : studentNumber))

export const SearchModal = ({
  savedSearchId,
  searchValues,
  setValues,
}: {
  savedSearchId?: string
  searchValues: SearchValues
  setValues: (values: SearchValues) => void
}) => {
  const navigate = useNavigate()
  const [modalOpen, setModalOpen] = useState(false)
  const { setStatusNotification } = useStatusNotification()
  const [courseInput, setCourseInput] = useState('')
  const [studentInput, setStudentInput] = useState('')
  const [name, setName] = useState('')
  const [selectedSearchId, setSelectedSearchId] = useState('')
  const { data: searchList = [], isFetching } = useGetSavedCompletedCoursesSearchesQuery()
  const [updateSearch] = useUpdateCompletedCoursesSearchMutation()
  const [createSearch] = useCreateCompletedCoursesSearchMutation()
  const [deleteSearch] = useDeleteCompletedCoursesSearchMutation()

  const handleOpenModal = () => {
    setModalOpen(true)
    setCourseInput(searchValues.courseCodes.join(', '))
    setStudentInput(searchValues.studentNumbers.join(', '))
    const currentSearch = searchList.find(search => search.id === savedSearchId)
    if (currentSearch) {
      setName(currentSearch.name)
      setSelectedSearchId(currentSearch.id)
    }
  }

  const clearForm = () => {
    setCourseInput('')
    setStudentInput('')
    setName('')
    setSelectedSearchId('')
  }

  const handleClose = () => {
    setModalOpen(false)
    clearForm()
  }

  const onDelete = async () => {
    await deleteSearch({ id: selectedSearchId })
    if (selectedSearchId === savedSearchId) {
      void navigate(SEARCH_PATH)
    }
    clearForm()
  }

  const onSave = async () => {
    const courseCodes = parseList(courseInput)
    const studentNumbers = parseStudentNumbers(studentInput)
    const result =
      selectedSearchId !== ''
        ? await updateSearch({ id: selectedSearchId, courseCodes, studentNumbers })
        : await createSearch({ courseCodes, studentNumbers, name })

    if (!result.data) {
      setStatusNotification('An error occurred while saving the search. Please try again.', 'error')
      return
    }
    setStatusNotification('The search was saved successfully.', 'success')
    setValues({ courseCodes, studentNumbers })
    void navigate(`${SEARCH_PATH}/${result.data.id}`)
    handleClose()
  }

  const onSelectSearch = (params: { id: string } | null) => {
    const selectedSearch = params && searchList.find(search => search.id === params.id)
    if (!selectedSearch) {
      clearForm()
      return
    }
    setCourseInput(selectedSearch.courseCodes.join(', '))
    setStudentInput(selectedSearch.studentNumbers.join(', '))
    setName(selectedSearch.name)
    setSelectedSearchId(selectedSearch.id)
  }

  const onSearch = (event: React.MouseEvent) => {
    event.preventDefault()
    const courseCodes = parseList(courseInput)
    const studentNumbers = parseStudentNumbers(studentInput)
    setValues({ courseCodes, studentNumbers })

    const selectedSearchValues = searchList.find(search => search.id === selectedSearchId)

    // If codes and studentnumbers are same as in the selected search,
    // route user to a search with /completedcoursessearch/<id>
    //
    // else go to /completedcoursessearch without id which gets wiped on refresh
    if (
      !!selectedSearchValues &&
      new Set(courseCodes).symmetricDifference(new Set(selectedSearchValues?.courseCodes ?? [])).size === 0 &&
      new Set(studentNumbers).symmetricDifference(new Set(selectedSearchValues?.studentNumbers ?? [])).size === 0
    ) {
      void navigate(`${SEARCH_PATH}/${selectedSearchId}`)
    } else {
      void navigate(SEARCH_PATH)
    }

    handleClose()
  }

  return (
    <>
      <Button data-cy="open-completed-courses-modal-button" onClick={handleOpenModal} variant="contained">
        Search completed courses of students
      </Button>
      <Dialog maxWidth="md" onClose={handleClose} open={modalOpen}>
        <DialogTitle>Search completed courses of students</DialogTitle>
        <DialogContent>
          <Stack spacing={2}>
            <Box>
              <Typography variant="body2">
                Insert one or more student numbers, separated by a space, a newline, a comma, or a semicolon.
              </Typography>
              <TextField
                data-cy="student-no-input"
                fullWidth
                minRows={3}
                maxRows={20}
                multiline
                onChange={event => setStudentInput(event.target.value)}
                placeholder="012345678, 012345679"
                value={studentInput}
              />
            </Box>
            <Box>
              <Typography variant="body2">
                Insert one or more courses, separated by a space, a newline, a comma, or a semicolon.
              </Typography>
              <TextField
                data-cy="course-list-input"
                fullWidth
                minRows={3}
                maxRows={20}
                multiline
                onChange={event => setCourseInput(event.target.value)}
                placeholder="TKT12345, PSYK-123"
                value={courseInput}
              />
            </Box>
            <Box>
              <Typography variant="body2">Insert name for this course list if you wish to save it.</Typography>
              <TextField
                data-cy="search-name"
                disabled={selectedSearchId !== ''}
                fullWidth
                onChange={event => setName(event.target.value)}
                placeholder="name"
                value={name}
              />
            </Box>
            <SearchHistory
              handleSearch={onSelectSearch}
              header="Saved course lists"
              items={searchList.map(({ id, name, updatedAt }) => ({
                id,
                text: name,
                timestamp: new Date(updatedAt),
                params: { id },
              }))}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Stack direction="row" justifyContent="space-between" px={2} width="100%">
            <Button onClick={handleClose} variant="text">
              Cancel
            </Button>
            <Stack direction="row" gap={1}>
              <Button
                color="error"
                data-cy="delete-courselist"
                disabled={!selectedSearchId || isFetching}
                endIcon={<DeleteIcon />}
                onClick={() => void onDelete()}
                variant="contained"
              >
                Delete
              </Button>
              <Button
                color="success"
                data-cy="save-courselist"
                disabled={!name || isFetching}
                endIcon={<SaveIcon />}
                onClick={() => void onSave()}
                variant="contained"
              >
                Save
              </Button>
              <Button
                data-cy="completed-courses-search-button"
                disabled={courseInput.trim() === '' || studentInput.trim() === ''}
                endIcon={<SendIcon />}
                onClick={onSearch}
                variant="contained"
              >
                Search
              </Button>
            </Stack>
          </Stack>
        </DialogActions>
      </Dialog>
    </>
  )
}
