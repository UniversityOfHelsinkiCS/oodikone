import { orderBy } from 'lodash-es'

import { selectAllFrom, bulkCreate } from '../../db/index'
import { SISStudyRight, SISStudyRightElement } from '../../db/models/index'
import logger from '../../utils/logger'
import { termRegistrationTypeToEnrollmenttype } from '../mapper'
import {
  getEducation,
  getSemesterCode,
  getEducationType,
  educationTypeToExtentcode,
  getOrganisationCode,
} from '../shared'

const TVEX_URN_CODE = 'urn:code:custom:hy-university-root-id:katu:katu1'

// This needs to be done because snapshot date times seem to be saved in UTC time (based on the fact that there are a lot of entries with time being 21:00 or 22:00)
const normalizeDateTime = date =>
  new Date(
    date.toLocaleString('se-SE', { timeZone: 'Europe/Helsinki', year: 'numeric', month: '2-digit', day: '2-digit' })
  )

const addDaysToDate = (date, days: number) => {
  if (!date) return null
  const newDate = new Date(date)
  newDate.setDate(newDate.getDate() + days)
  return newDate
}

const getStudyRightSemesterEnrollments = semesterEnrollments => {
  if (!semesterEnrollments || semesterEnrollments.length === 0) return null
  return semesterEnrollments.map(termRegistration => {
    const {
      studyTerm: { termIndex, studyYearStartYear },
      termRegistrationType,
      statutoryAbsence,
    } = termRegistration

    const type = termRegistrationTypeToEnrollmenttype(termRegistrationType)
    const semester = getSemesterCode(studyYearStartYear, termIndex)
    return type === 2 ? { type, semester, statutoryAbsence } : { type, semester }
  })
}

const studyRightMapper = (personIdToStudentNumber, admissionNamesById, semesterEnrollments) => studyRight => {
  try {
    const semesterEnrollmentsForStudyRight = semesterEnrollments.find(
      ({ study_right_id }) => study_right_id === studyRight.id
    )?.term_registrations
    const studyRightEducation = getEducation(studyRight.education_id)
    if (!studyRightEducation) return null

    const educationType = getEducationType(studyRightEducation.education_type)
    const extentCode = educationTypeToExtentcode[educationType.id] ?? educationTypeToExtentcode[educationType.parent_id]

    return {
      id: studyRight.id,
      // validityPeriod of a study right always has a start date but not always an end date. The interval is end exclusive so we need to subtract one day from the end date to get the "real" end date.
      startDate: new Date(studyRight.valid.startDate),
      endDate: addDaysToDate(studyRight.valid.endDate, -1),
      studyStartDate: studyRight.study_start_date ? new Date(studyRight.study_start_date) : null,
      // cancellationType is always 'RESCINDED' or 'CANCELLED_BY_ADMINISTRATION'
      cancelled: studyRight.study_right_cancellation != null,
      studentNumber: personIdToStudentNumber[studyRight.person_id],
      extentCode,
      admissionType: admissionNamesById[studyRight.admission_type_urn],
      semesterEnrollments: getStudyRightSemesterEnrollments(semesterEnrollmentsForStudyRight),
      transferInfo: studyRight.study_right_transfer,
      facultyCode: getOrganisationCode(studyRight.organisation_id),
      expirationRuleUrns: studyRight.study_right_expiration_rules_urn,
      tvex: !!studyRight.code_urns?.includes(TVEX_URN_CODE),
    }
  } catch (error) {
    logger.error(`Study right mapping failed for studyRightId ${studyRight.id}`, error)
    return null
  }
}

const getCorrectStartDateForProgramme = (
  phase: number,
  isFirstProgramme: boolean,
  latestSnapshot,
  startDateFromSnapshot
) => {
  if (phase === 1) {
    return isFirstProgramme ? new Date(latestSnapshot.valid.startDate) : startDateFromSnapshot
  }
  if (!latestSnapshot.study_right_graduation?.phase1GraduationDate) return null
  return isFirstProgramme
    ? addDaysToDate(latestSnapshot.study_right_graduation.phase1GraduationDate, 1)
    : startDateFromSnapshot
}

// Versions of a module share a group id, but can have different codes and names
const getModuleVersionAt = (moduleVersions: any[], date: Date) => {
  const getStartDate = module => new Date(module.validity_period?.startDate ?? 0)
  const newestFirst = orderBy(moduleVersions, getStartDate, 'desc')
  return newestFirst.find(version => getStartDate(version) <= date) ?? newestFirst.at(-1)
}

// Each programme (educationPhase1/2GroupId) has their own study right element.
// Study tracks (educationPhase1/2ChildGroupId) belong to the corresponding study right element.
const studyRightElementMapper =
  (phase: number, latestSnapshot, moduleVersionsByGroupId) =>
  ([groupId, { startDate, endDate, studyTrackGroupId, graduated }]: [string, any]) => {
    // Graduated students keep the version they graduated from
    const versionDate = graduated ? endDate : new Date()
    const educationInfo = getModuleVersionAt(moduleVersionsByGroupId[groupId], versionDate)
    const code = educationInfo.code

    const studyTrackInfo = getModuleVersionAt(moduleVersionsByGroupId[studyTrackGroupId] ?? [], versionDate)
    const studyTrack = studyTrackGroupId ? { code: studyTrackInfo?.code, name: studyTrackInfo?.name } : null

    return {
      startDate,
      endDate,
      code,
      name: educationInfo.name,
      id: `${latestSnapshot.id}-${code}`,
      phase,
      studyRightId: latestSnapshot.id,
      studyTrack,
      graduated: !!graduated,
      degreeProgrammeType: educationInfo.degree_program_type_urn,
    }
  }

export const updateSISStudyRights = async (groupedStudyRights, personIdToStudentNumber, semesterEnrollments) => {
  const admissionTypes = (await selectAllFrom('admission_types')).reduce(
    (acc, curr) => ({ ...acc, [curr.id]: curr.name.fi }),
    {}
  )
  const mapStudyRight = studyRightMapper(personIdToStudentNumber, admissionTypes, semesterEnrollments)

  // Latest snapshot of each study right
  const latestStudyRights = Object.values<any>(groupedStudyRights).reduce((acc: any[], curr) => {
    acc.push(curr[0])
    return acc
  }, [])

  const formattedStudyRights = latestStudyRights.map(mapStudyRight).filter(studyRight => !!studyRight)

  await bulkCreate(SISStudyRight, formattedStudyRights)
  return new Set(formattedStudyRights.map(studyRight => studyRight.id))
}

/**
 * How to studyRightElement:
 *
 * SISU only understands study rights and education phases (there are no elements like in Oodikone).
 * All changes to a study right generate a new snapshot, where the ID remains the same, but other fields can have _arbitrary_ changes. The "state" of each snapshot is valid from the snapshot_date_time, until the date_time of the next snapshot.
 *
 * The current programme of a student is fetched from accepted_selection_path, educationPhase1/2GroupIds.
 * Study tracks for said programmes (educations) are under the educationPhase1/2ChildGroupids.
 *
 * If student changes programs within the same study right, *or is migrated to a new degree programme*,
 * this can be seen by observing changes in the said groupIds between snapshots.
 * Therefore, to get the time of transfer, the `snapshotDateTime` of the snapshot where the education has changed is used.
 *
 * If a previous snapshot has no educationGroupId for phase 2, but a following one does, this (usually) indicates graduation and moving to the higher (master's level) degree programme. Sometimes educationGroupIds for both phases 1 and 2 are granted simultaneously. In this case the student is assumed to be in phase 1 studies until a graduation for the phase exists.
 *
 * This iterates through the snapshots in *best guess™* chronological order and creates relevant entities from that.
 *
 * @returns phase 1/2 studyRightElement skeletons containing programme/studytrack group ids, start/end dates, graduation info, but missing some education metadata.
 */
const buildStudyRightElements = (studyRightSnapshots, moduleVersionsByGroupId) => {
  const phase1Elements = {}
  const phase2Elements = {}

  let latestValidSnapshot: any = null
  let lastPhase1Id: string | null = null
  let lastPhase2Id: string | null = null
  let graduatedPhase1 = false
  let graduatedPhase2 = false

  for (let i = studyRightSnapshots.length - 1; i >= 0; i--) {
    const snapshot = studyRightSnapshots[i]

    if (!snapshot.accepted_selection_path) continue

    const {
      snapshot_date_time,
      accepted_selection_path: {
        educationPhase1GroupId,
        educationPhase1ChildGroupId,
        educationPhase2GroupId,
        educationPhase2ChildGroupId,
      },
      valid,
      study_right_graduation,
    } = snapshot

    // snapshot_date_time is not always defined (at least with some non-degree-leading programmes)
    // In that case fallback to the start of the study rights validity period.
    const normalizedDateTime = normalizeDateTime(snapshot_date_time || valid.startDate)

    const addElementToMap = (phase: number, phaseElements, groupId: string) => {
      // Skip elements that don't have id matching to a programme
      if (!(groupId in moduleVersionsByGroupId)) return

      const isNewGroupId = !(groupId in phaseElements)
      if (isNewGroupId) {
        phaseElements[groupId] = {
          startDate: getCorrectStartDateForProgramme(
            phase,
            Object.keys(phaseElements).length === 0,
            snapshot,
            normalizedDateTime
          ),
        }
      }

      const lastPhaseId = phase === 1 ? lastPhase1Id : lastPhase2Id
      // If the next snapshot has a different groupId for the same phase,
      // we can assume the student has moved programmes.
      // Therefore the previous element must come to an end.
      if (lastPhaseId !== null && lastPhaseId !== groupId) {
        // EXCEPTION: If student seems to move programmes as follows "a" -> "b" -> "a"
        // This is likely a mistake in the data. In this case drop "b" programme completely.
        // See for example study right hy-opinoik-130863612
        // (Oodikone can't display the same study right element twice with different start/enddates anyway).
        if (!isNewGroupId) {
          delete phaseElements[lastPhaseId]
          delete phaseElements[groupId].endDate
        } else {
          phaseElements[lastPhaseId].endDate = addDaysToDate(normalizedDateTime, -1)
        }
      }

      if (phase === 1) {
        lastPhase1Id = groupId
        if (study_right_graduation?.phase1GraduationDate) {
          phaseElements[groupId].endDate = normalizeDateTime(study_right_graduation.phase1GraduationDate)
          phaseElements[groupId].graduated = true
          graduatedPhase1 = true
        }
      } else {
        lastPhase2Id = groupId
        if (study_right_graduation?.phase2GraduationDate) {
          phaseElements[groupId].endDate = normalizeDateTime(study_right_graduation.phase2GraduationDate)
          phaseElements[groupId].graduated = true
          graduatedPhase2 = true
        }
      }
      // The latest snapshot might be broken, see e.g. study right hy-opinoik-136933998
      // (latest snapshot is missing graduations and phase2 programme is moved to phase1, with no trace of prior phase1 education)
      // If a snapshot has made it this far, it is likely not broken.
      latestValidSnapshot = snapshot
    }

    // Whenever adjustments are made to a study right, a new snapshot is created.
    // Sometimes such adjustments are made to student's phase 1 studies when the student has already moved to phase 2.
    // In this case a new snapshot is created that could be missing the phase 2 entirely,
    // making the snapshots (ordered by snapshot_date_time) no longer depict the study right events in chronological order.
    // Solution: ignore events to phases the student has already graduated from.
    // See for example study right hy-opinoik-78676889, order by snapshot_date_time.
    if (educationPhase1GroupId && !graduatedPhase1) {
      try {
        addElementToMap(1, phase1Elements, educationPhase1GroupId)
      } catch (error) {
        logger.error(`Failed to generate phase 1 element for studyright id ${snapshot.id}.\nError: ${error}`)
        throw error
      }
    }

    if (educationPhase2GroupId && graduatedPhase1 && !graduatedPhase2) {
      try {
        addElementToMap(2, phase2Elements, educationPhase2GroupId)
      } catch (error) {
        logger.error(`Failed to generate phase 2 element for studyright id ${snapshot.id}.\nError: ${error}`)
        throw error
      }
    }

    // We only take one study track per groupId (degree programme).
    // Study track from a newer snapshot will replace the previous one.
    // If there's no study track in a newer snapshot with the same groupId, we conclude that the study track has been removed.
    const addStudyTracks = (groupId: string, childGroupId: string, phaseElements) => {
      if (!phaseElements[groupId]) return
      if (childGroupId) {
        phaseElements[groupId].studyTrackGroupId = childGroupId
      } else {
        delete phaseElements[groupId].studyTrackGroupId
      }
    }

    addStudyTracks(educationPhase1GroupId, educationPhase1ChildGroupId, phase1Elements)
    addStudyTracks(educationPhase2GroupId, educationPhase2ChildGroupId, phase2Elements)
  }

  // The ongoing not-graduated elements do not yet have end date
  // Add end of studyright's validity period as the end
  // (it overshoots by a day so subtract that)
  const addMissingEndDates = phaseElements => {
    for (const groupId of Object.keys(phaseElements)) {
      phaseElements[groupId].endDate ??= addDaysToDate(latestValidSnapshot.valid.endDate, -1)
    }
  }

  addMissingEndDates(phase1Elements)
  addMissingEndDates(phase2Elements)

  const byStartDate = (a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()

  return {
    phase1Elements: Object.entries(phase1Elements).sort(byStartDate),
    phase2Elements: Object.entries(phase2Elements).sort(byStartDate),
  }
}

export const updateSISStudyRightElements = async (
  groupedStudyRights,
  moduleVersionsByGroupId,
  createdStudyRights: Set<string>
) => {
  const studyRightElements: any[] = []

  for (const group of groupedStudyRights) {
    const latestSnapshot = group[0]
    // This means that no study right with this id was created, so we don't want to create any study right elements for it either
    if (!createdStudyRights.has(latestSnapshot.id)) continue

    const { phase1Elements, phase2Elements } = buildStudyRightElements(group, moduleVersionsByGroupId)

    if (phase1Elements.length) {
      const mapper = studyRightElementMapper(1, latestSnapshot, moduleVersionsByGroupId)
      studyRightElements.push(...phase1Elements.map(mapper))
    }

    if (phase2Elements.length) {
      const mapper = studyRightElementMapper(2, latestSnapshot, moduleVersionsByGroupId)
      studyRightElements.push(...phase2Elements.map(mapper))
    }
  }

  for (const sre of studyRightElements) {
    if (!sre.startDate)
      logger.warn(`Creating study right element with no startDate for study right: ${sre.studyRightId}`)
  }

  await bulkCreate(SISStudyRightElement, studyRightElements)
}
