import { expect } from '@playwright/test'
import { init } from '../support/commands'

const progressLevels = ['bachelors', 'bachelor-masters', 'masters', 'doctoral']
const graduationTimesLevels = ['bachelor', 'bcMsCombo', 'master', 'doctor']

export const checkProgressBarCharts = async (page: Parameters<typeof init>[0]) => {
  for (const level of progressLevels) {
    await expect(page.getByTestId(`faculty-${level}-progress-bar-chart-section`)).toBeVisible({ timeout: 60_000 })
  }
}

export const checkProgressTables = async (page: Parameters<typeof init>[0]) => {
  for (const level of progressLevels) {
    await expect(page.getByTestId(`${level}-faculty-progress-table`)).toBeVisible()
  }
}

export const checkGraduationCharts = async (page: Parameters<typeof init>[0], mode: string) => {
  for (const level of graduationTimesLevels) {
    const chart = page.getByTestId(`${level}-${mode}-bar-chart`)
    await expect(chart).toBeVisible()
    await expect(chart.getByText('Loading content')).not.toBeVisible()
  }
}

export const openUniversity = async (page: Parameters<typeof init>[0]) => {
  await init(page, '/university')
  await expect(page.getByRole('heading', { name: 'University', exact: true })).toBeVisible()
}
