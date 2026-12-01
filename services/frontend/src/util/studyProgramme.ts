export { getGraduationGraphTitle } from '@oodikone/shared/util/studyProgramme'

export const isNewProgramme = (programmeCode: string) => {
  return (
    programmeCode.includes('KH') ||
    programmeCode.includes('MH') ||
    /^(T)[0-9]{6}$/.test(programmeCode) ||
    /^(DP)\d{3}$/.test(programmeCode)
  )
}

export const isMedicalProgramme = (programmeCode: string) => {
  return ['KH90_001', 'MH30_001', 'MH30_003'].includes(programmeCode)
}

export const isBachelorOrLicentiateProgramme = (programmeCode: string) => {
  return programmeCode.includes('KH') || ['MH30_001', 'MH30_003'].includes(programmeCode)
}
