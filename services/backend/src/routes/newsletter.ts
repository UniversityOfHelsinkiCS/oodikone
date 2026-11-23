import { Router } from 'express'

import { generateNewsletterSource } from '@/services/newsletter'

const router = Router()

router.get('/', (_req, res) => {
  // const { programmes } = req.body ?? { programmes: [] }

  const content = generateNewsletterSource([])

  res.status(200).json({ status: 'ok', content })
})

export default router
