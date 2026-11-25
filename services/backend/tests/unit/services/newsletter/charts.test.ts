import { describe, it, assert } from 'vitest'

import {
  acceptedGraduatedOption,
  closeToGraduationCancelledOption,
  graduationTimesOption,
  graphColors,
  renderChart,
} from '@/services/newsletter/charts'
import { basicStats, graduationStats } from './fixtures'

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

  it('should put the lower label beside the point when it is close to the year axis', () => {
    const option = acceptedGraduatedOption({
      ...basicStats,
      graphStats: [
        { name: 'Accepted', data: [100, 100, 0] },
        { name: 'Graduated', data: [9, 10, 0] },
      ],
    })
    const [accepted, graduated] = option.series as PointSeries[]

    assert.deepEqual(
      accepted.data.map(({ label }) => label.position),
      ['top', 'top', 'top']
    )
    assert.deepEqual(
      graduated.data.map(({ label }) => label.position),
      ['right', 'bottom', 'right']
    )
  })

  it('should break down graduation times per year with averages', () => {
    const option = graduationTimesOption(graduationStats.graduationTimes)
    const series = option.series as Series[]

    assert.deepEqual((option.yAxis as Axis).data, ['2025 (avg 7.3 semesters)', '2024 (avg 6.5 semesters)'])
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

  it('should show close to graduation and cancelled as two bars', () => {
    const option = closeToGraduationCancelledOption({ closeToGraduation: 12, cancelled: 7, cancelledYear: '2025' })
    const [series] = option.series as { data: { value: number }[] }[]

    assert.deepEqual((option.xAxis as Axis).data, ['Close to graduation', 'Cancelled (2025)'])
    assert.deepEqual(
      series.data.map(({ value }) => value),
      [12, 7]
    )
  })

  it('should render an option to SVG', () => {
    const svg = renderChart(acceptedGraduatedOption(basicStats), { width: 600, height: 300 })

    assert.match(svg, /^<svg/)
    assert.include(svg, 'Accepted')
  })
})
