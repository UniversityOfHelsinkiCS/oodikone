export type StudentCredits = { studentNumber: string; credits: number }

export type CreditCategory = { credits: number; studentNumbers: string[] }

export const groupStudentsByCredits = (students: StudentCredits[]): CreditCategory[] => {
  const studentNumbersByCredits = new Map<number, string[]>()
  students.forEach(({ studentNumber, credits }) => {
    const studentNumbers = studentNumbersByCredits.get(credits) ?? []
    studentNumbers.push(studentNumber)
    studentNumbersByCredits.set(credits, studentNumbers)
  })

  return Array.from(studentNumbersByCredits, ([credits, studentNumbers]) => ({ credits, studentNumbers })).sort(
    (a, b) => b.credits - a.credits
  )
}
