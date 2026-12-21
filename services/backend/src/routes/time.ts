import { now } from '../util/clock'
import { Router } from 'express'

const router = Router()

/** Used for checking that backend is using the correct test-time */
router.get<never, { time: Date }>('/', (_, res) => {
  const time = now()
  return res.status(200).json({ time })
})

export default router
