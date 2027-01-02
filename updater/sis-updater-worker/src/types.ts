export type Name = {
  fi?: string
  en?: string
  sv?: string
}

export type StudyTrack = {
  code?: string
  name?: Name
}

export type SemesterEnrollment = {
  type: number
  semester: number
  statutoryAbsence?: boolean
}

export type TransferInfo = {
  originalStartDate?: string
  usedTerms?: number
  usedAbsenceTerms?: number
  usedStatutoryAbsenceTerms?: number
  originalUniversityUrn?: string
  transferComments?: string
}

export type ValidityPeriod = {
  startDate?: string
  endDate?: string
}

export type OrganizationShare = ValidityPeriod & {
  share: number
}
