// Now "Class statistics" in UI

const getPath = (programme: string) => {
  return `/populations?months=49&semesters=FALL&semesters=SPRING&programme=${programme}&years=2020`
}

export const pathToMathBSc2020 = getPath('KH50_001')
export const pathToMathMSc2020 = getPath('MH50_001')
