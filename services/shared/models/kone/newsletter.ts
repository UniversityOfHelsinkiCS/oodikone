export type Newsletter = {
  id: number
  title: string
  programmeCodes: string[]
  pdf: Buffer
  generatedAt: Date
  createdAt: Date
  updatedAt: Date
}
