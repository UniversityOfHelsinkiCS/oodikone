import logger from '../../util/logger'

const BYTES_IN_MB = 1024 * 1024
const COMMAND_OUTPUT_TAIL_LENGTH = 4000

const stageMeta = (startedAt: number, meta: object) => ({
  durationMs: Math.round(performance.now() - startedAt),
  heapUsedMb: Math.round(process.memoryUsage().heapUsed / BYTES_IN_MB),
  ...meta,
})

export const logStage = (stage: string, startedAt: number, meta: object = {}) =>
  logger.info({ message: `Newsletter: ${stage}`, meta: stageMeta(startedAt, meta) })

export const logStageDebug = (stage: string, startedAt: number, meta: object = {}) =>
  logger.debug({ message: `Newsletter: ${stage}`, meta: stageMeta(startedAt, meta) })

export const logWarning = (message: string, meta: object = {}) =>
  logger.warn({ message: `Newsletter: ${message}`, meta })

export const outputTail = (output: string) => output.slice(-COMMAND_OUTPUT_TAIL_LENGTH)

const commandOutput = (error: unknown) => {
  if (typeof error !== 'object' || error === null) return ''
  const { stdout, stderr } = error as { stdout?: Buffer | string; stderr?: Buffer | string }
  return outputTail(`${stdout?.toString() ?? ''}${stderr?.toString() ?? ''}`)
}

export const logCommandFailure = (step: string, error: unknown, meta: object = {}) =>
  logger.error({
    message: `Newsletter: ${step} failed`,
    error,
    meta: { step, ...meta, output: commandOutput(error) },
  })
