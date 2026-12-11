import { describe, it, assert } from 'vitest'

import {
  acceptedGraduatedOption,
  closeToGraduationCancelledOption,
  graduationTimesOption,
  graphColors,
  hasAcceptedOrGraduated,
  hasCloseToGraduationOrCancelled,
  hasGraduationTimes,
  latestGraduationTimes,
  renderChart,
  withLatestStartingYears,
  withLatestYears,
} from '@/services/newsletter/charts'
import { basicStats, graduationStats, programmeData, wideGraduationTimes, wideStartingYearStats } from './fixtures'

type Series = { name?: string; data: unknown[] }
type PointSeries = {
  name: string
  lineStyle: { color: string }
  data: { value: number; label: { position: string } }[]
}
type Axis = { data: string[] }

void describe('Newsletter charts', () => {
  it('should plot accepted and graduated by year', () => {
    const option = acceptedGraduatedOption(basicStats)
    const series = option.series as PointSeries[]

    assert.deepEqual((option.xAxis as Axis).data, ['2023', '2024', '2025'])
    assert.deepEqual(
      series.map(({ name, data }) => ({ name, data: data.map(({ value }) => value) })),
      [
        { name: 'Accepted', data: [100, 110, 120] },
        { name: 'Graduated', data: [40, 50, 60] },
      ]
    )
  })

  it('should colour accepted and graduated like the overview line graph', () => {
    const [accepted, graduated] = acceptedGraduatedOption(basicStats).series as PointSeries[]

    assert.strictEqual(accepted.lineStyle.color, graphColors[1])
    assert.strictEqual(graduated.lineStyle.color, graphColors[2])
  })

  it('should put labels of the higher series above and the lower below each year', () => {
    const option = acceptedGraduatedOption({
      ...basicStats,
      graphStats: [
        { name: 'Accepted', data: [50, 50, 49] },
        { name: 'Graduated', data: [49, 50, 50] },
      ],
    })
    const [accepted, graduated] = option.series as PointSeries[]

    assert.deepEqual(
      accepted.data.map(({ label }) => label.position),
      ['top', 'top', 'bottom']
    )
    assert.deepEqual(
      graduated.data.map(({ label }) => label.position),
      ['bottom', 'bottom', 'top']
    )
  })

  it('should break down graduation times per graduation year as separate bars', () => {
    const option = graduationTimesOption(graduationStats.graduationTimes)
    const series = option.series as (Series & { stack?: string })[]

    assert.deepEqual((option.yAxis as Axis).data, ['2025', '2024'])
    assert.isTrue(series.every(({ stack }) => stack === undefined))
    assert.deepEqual(
      series.map(({ data }) => data),
      [
        [4, 5],
        [5, 3],
        [1, 0],
      ]
    )
  })

  it('should label the on time limit in semesters', () => {
    const [onTime] = graduationTimesOption(graduationStats.graduationTimes).series as Series[]

    assert.strictEqual(onTime.name, 'On time (≤ 6 semesters)')
  })

  it('should show close to graduation and cancelled as bars for each starting year', () => {
    const option = closeToGraduationCancelledOption(programmeData('KH50_001', 'Matikan kandi').startingYearStats)
    const series = option.series as (Series & { type: string; stack?: string })[]

    assert.deepEqual((option.xAxis as Axis).data, ['2022 - 2023', '2023 - 2024', '2024 - 2025'])
    assert.isTrue(series.every(({ type, stack }) => type === 'bar' && stack === undefined))
    assert.deepEqual(
      series.map(({ name, data }) => ({ name, data })),
      [
        { name: 'Close to graduation', data: [2, 3, 12] },
        { name: 'Cancelled', data: [4, 5, 6] },
      ]
    )
  })

  it('should keep only the five latest starting years', () => {
    const latest = withLatestStartingYears(wideStartingYearStats)

    assert.deepEqual(latest, {
      years: ['2022 - 2023', '2023 - 2024', '2024 - 2025', '2025 - 2026', '2026 - 2027'],
      closeToGraduation: [21, 9, 3, 0, 0],
      cancelled: [7, 5, 6, 4, 1],
    })
  })

  it('should render an option to SVG', () => {
    const svg = renderChart(acceptedGraduatedOption(basicStats), { width: 600, height: 300 })

    assert.match(svg, /^<svg/)
    assert.include(svg, 'Accepted')
  })

  it('should keep only the five latest academic years of basic stats', () => {
    const years = ['2019 - 2020', '2020 - 2021', '2021 - 2022', '2022 - 2023', '2023 - 2024', '2024 - 2025']
    const stats = { ...basicStats, years, graphStats: [{ name: 'Accepted', data: [1, 2, 3, 4, 5, 6] }] }
    const latest = withLatestYears(stats)

    assert.deepEqual(latest.years, years.slice(1))
    assert.deepEqual(latest.graphStats[0].data, [2, 3, 4, 5, 6])
  })

  it('should keep only the five latest graduation years', () => {
    const latest = latestGraduationTimes(wideGraduationTimes)

    assert.deepEqual(
      latest.medians.map(({ name }) => name),
      ['2025', '2024', '2023', '2022', '2021']
    )
    assert.strictEqual(latest.goal, wideGraduationTimes.goal)
  })

  it('should find students only in the years shown in the accepted vs graduated chart', () => {
    const onlyOldYears = {
      ...basicStats,
      years: [2019, 2020, 2021, 2022, 2023, 2024],
      graphStats: [
        { name: 'Accepted', data: [3, 0, 0, 0, 0, 0] },
        { name: 'Graduated', data: [2, 0, 0, 0, 0, 0] },
        { name: 'Cancelled', data: [0, 1, 1, 1, 1, 1] },
      ],
    }

    assert.isTrue(hasAcceptedOrGraduated(basicStats))
    assert.isFalse(hasAcceptedOrGraduated(onlyOldYears))
    assert.isFalse(hasAcceptedOrGraduated({ ...basicStats, years: [], graphStats: [] }))
  })

  it('should find students only in the years shown in the graduation times chart', () => {
    const zeroLatestYears = {
      ...wideGraduationTimes,
      medians: wideGraduationTimes.medians.map((median, index) =>
        index < 5 ? { ...median, statistics: { onTime: 0, yearOver: 0, wayOver: 0 } } : median
      ),
    }

    assert.isTrue(hasGraduationTimes(graduationStats.graduationTimes))
    assert.isFalse(hasGraduationTimes(zeroLatestYears))
    assert.isFalse(hasGraduationTimes({ goal: 6, medians: [] }))
  })

  it('should find students only in the years shown in the close to graduation and cancelled chart', () => {
    const onlyOldYears = {
      years: ['2019', '2020', '2021', '2022', '2023', '2024'],
      closeToGraduation: [5, 0, 0, 0, 0, 0],
      cancelled: [3, 0, 0, 0, 0, 0],
    }

    assert.isTrue(hasCloseToGraduationOrCancelled(wideStartingYearStats))
    assert.isFalse(hasCloseToGraduationOrCancelled(onlyOldYears))
    assert.isFalse(hasCloseToGraduationOrCancelled({ years: [], closeToGraduation: [], cancelled: [] }))
  })
})
