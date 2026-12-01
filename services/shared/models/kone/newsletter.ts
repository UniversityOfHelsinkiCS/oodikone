export type Newsletter = {
  id: number
  title: string
  programmeCodes: string[]
  pdf: Buffer
  generatedAt: Date
  createdAt: Date
  updatedAt: Date
}

/** Newsletter without its PDF, which is served separately from `/newsletter/:id/pdf` */
export type NewsletterInfo = Omit<Newsletter, 'pdf'>
