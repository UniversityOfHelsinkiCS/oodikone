import { ProgrammeModuleModel } from '../models'
import logger from './logger'

export const logInfoForGrafana = async (code: string, combinedProgramme: string) => {
  const programme = await ProgrammeModuleModel.findOne({ where: { code }, raw: true })
  if (!programme) {
    logger.error('Degree programme not found', { studyprogrammeCode: code })
    return
  }

  const programmeCode = combinedProgramme ? `${programme.code}-${combinedProgramme}` : programme.code
  logger.info('Degree programme', {
    meta: {
      studyprogrammeName: combinedProgramme ? `${programme.name.fi} + maisteri` : programme.name.fi,
      studyprogrammeCode: programmeCode,
    },
  })
}
