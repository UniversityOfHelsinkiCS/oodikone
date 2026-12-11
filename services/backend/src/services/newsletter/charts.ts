import * as echarts from 'echarts'

import { ChartGraduationTimes } from '@oodikone/shared/types/graduations'
import { BasicStats } from '@oodikone/shared/types/studyProgramme'
import type { StartingYearStats } from './data'

type ChartOption = echarts.EChartsCoreOption
type ChartSize = { width: number; height: number }

export const graphColors = ['#7cb5ec', '#90ed7d', '#434348', '#f7a35c', '#FFF000', '#2b908f', '#f45b5b', '#91e8e1']
const graduationTimeColors = { onTime: '#90a959', yearOver: '#fee191', wayOver: '#fb6962' }
const labelColor = '#424949'

// ECharts SSR estimates text widths with Arial metrics, and Liberation Sans is Arial metric-compatible
const CHART_FONT_FAMILY = 'Liberation Sans'

export const renderChart = (option: ChartOption, { width, height }: ChartSize) => {
  const chart = echarts.init(null, null, { renderer: 'svg', ssr: true, width, height })
  try {
    chart.setOption({ animation: false, textStyle: { fontFamily: CHART_FONT_FAMILY }, ...option })
    return chart.renderToSVGString()
  } finally {
    chart.dispose()
  }
}

export const CHART_YEAR_COUNT = 5

/** Basic stats years are oldest first */
export const withLatestYears = (stats: BasicStats): BasicStats => ({
  ...stats,
  years: stats.years.slice(-CHART_YEAR_COUNT),
  graphStats: stats.graphStats.map(series => ({ ...series, data: series.data.slice(-CHART_YEAR_COUNT) })),
})

/** Graduation times are newest first */
export const latestGraduationTimes = (graduationTimes: ChartGraduationTimes): ChartGraduationTimes => ({
  ...graduationTimes,
  medians: graduationTimes.medians.slice(0, CHART_YEAR_COUNT),
})

const findSeries = (stats: BasicStats, name: string) =>
  stats.graphStats.find(series => series.name === name)?.data ?? []

const hasStudents = (counts: number[]) => counts.some(count => count > 0)

export const hasAcceptedOrGraduated = (stats: BasicStats) => {
  const latest = withLatestYears(stats)
  return hasStudents([...findSeries(latest, 'Accepted'), ...findSeries(latest, 'Graduated')])
}

export const hasGraduationTimes = (graduationTimes: ChartGraduationTimes) =>
  hasStudents(
    latestGraduationTimes(graduationTimes).medians.flatMap(({ statistics }) => [
      statistics.onTime,
      statistics.yearOver,
      statistics.wayOver,
    ])
  )

const pointLabel = (position: 'top' | 'bottom' | 'right') => ({ show: true, position, color: labelColor })

/** Determines the point label position so that it doesn't overlap with the bottom */
const labelPosition = (isHigher: boolean, value: number, maxValue: number) => {
  const nearAxisThreshold = 0.1 * maxValue
  if (isHigher) return 'top'
  return value < nearAxisThreshold ? 'top' : 'bottom'
}

/** Colours should be the same as in the frontend LineGraph */
const overviewSeriesColor = (stats: BasicStats, name: string) => {
  const index = Math.max(
    stats.graphStats.findIndex(series => series.name === name),
    0
  )
  return graphColors[index % graphColors.length]
}

const acceptedGraduatedSeries = (stats: BasicStats) => {
  const accepted = findSeries(stats, 'Accepted')
  const graduated = findSeries(stats, 'Graduated')
  const maxValue = Math.max(...accepted, ...graduated, 0)
  const lineSeries = (name: string, values: number[], isHigher: (value: number, index: number) => boolean) => {
    const color = overviewSeriesColor(stats, name)
    return {
      name,
      type: 'line',
      itemStyle: { color },
      lineStyle: { color },
      data: values.map((value, index) => ({
        value,
        label: pointLabel(labelPosition(isHigher(value, index), value, maxValue)),
      })),
    }
  }
  return [
    lineSeries('Accepted', accepted, (value, index) => value >= (graduated[index] ?? 0)),
    lineSeries('Graduated', graduated, (value, index) => value > (accepted[index] ?? 0)),
  ]
}

export const acceptedGraduatedOption = (stats: BasicStats): ChartOption => ({
  legend: { bottom: 0 },
  grid: { top: 30, left: 20, right: 20, bottom: 40, containLabel: true },
  xAxis: { type: 'category', data: stats.years.map(String) },
  yAxis: { type: 'value', minInterval: 1, name: 'Students' },
  labelLayout: { moveOverlap: 'shiftY' },
  series: acceptedGraduatedSeries(stats),
})

export const graduationTimesOption = (graduationTimes: ChartGraduationTimes): ChartOption => {
  const series = [
    { name: `On time (≤ ${graduationTimes.goal} semesters)`, key: 'onTime' },
    { name: 'Max. year overtime', key: 'yearOver' },
    { name: 'Overtime', key: 'wayOver' },
  ] as const

  // NOTE: Many magic numbers
  return {
    legend: { bottom: 0, itemGap: 24 },
    grid: { top: 30, left: 20, right: 40, bottom: 50, containLabel: true },
    xAxis: { type: 'value', min: 0, minInterval: 1, name: 'Number of students', nameLocation: 'middle', nameGap: 28 },
    yAxis: {
      type: 'category',
      data: graduationTimes.medians.map(({ name }) => name),
      inverse: true,
      name: 'Graduation year',
      nameLocation: 'start',
      nameGap: 12,
      z: 10,
    },
    series: series.map(({ name, key }) => ({
      name,
      type: 'bar',
      barWidth: 12,
      itemStyle: { color: graduationTimeColors[key] },
      data: graduationTimes.medians.map(({ statistics }) => statistics[key]),
      label: {
        show: true,
        position: 'right',
        color: labelColor,
        formatter: ({ value }: { value: number }) => (value ? `${value}` : ''),
      },
    })),
  }
}

/** Magic numbers to approximate chart height */
export const graduationTimesChartHeight = (yearCount: number) => Math.max(yearCount, 1) * 55 + 110

/** Colours should be the same as in the frontend BarChart of graduated and thesis writers */
const barChartColors = ['#003E65', '#1392c2']

export const withLatestStartingYears = (stats: StartingYearStats): StartingYearStats => ({
  years: stats.years.slice(-CHART_YEAR_COUNT),
  closeToGraduation: stats.closeToGraduation.slice(-CHART_YEAR_COUNT),
  cancelled: stats.cancelled.slice(-CHART_YEAR_COUNT),
})

export const hasCloseToGraduationOrCancelled = (stats: StartingYearStats) => {
  const { closeToGraduation, cancelled } = withLatestStartingYears(stats)
  return hasStudents([...closeToGraduation, ...cancelled])
}

export const closeToGraduationCancelledOption = (stats: StartingYearStats): ChartOption => {
  const series = [
    { name: 'Close to graduation', data: stats.closeToGraduation },
    { name: 'Cancelled', data: stats.cancelled },
  ]
  return {
    legend: { bottom: 0 },
    grid: { top: 30, left: 20, right: 20, bottom: 40, containLabel: true },
    xAxis: { type: 'category', data: stats.years },
    yAxis: { type: 'value', min: 0, minInterval: 1, name: 'Students' },
    series: series.map(({ name, data }, index) => ({
      name,
      type: 'bar',
      itemStyle: { color: barChartColors[index] },
      data,
      label: { show: true, position: 'top', color: labelColor },
    })),
  }
}
