import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll, assert } from 'vitest'

import { CloseToGraduationResBody } from '@oodikone/shared/routes/closeToGraduation'
import { Name } from '@oodikone/shared/types'
import { BasicStats, ProgrammeGraduationStats } from '@oodikone/shared/types/studyProgramme'
import { escapeLatex, latexProgrammesBeforeOrAfter } from '@/services/newsletter'
import {
  acceptedGraduatedOption,
  CHART_YEAR_COUNT,
  graduationTimesOption,
  latestGraduationTimes,
  withLatestYears,
} from '@/services/newsletter/charts'
import {
  getCloseToGraduationCounts,
  getNewsletterProgrammeData,
  NewsletterProgrammeData,
} from '@/services/newsletter/data'
import { initTests, ResponseWithBody } from '../utils'

const adminHeaders = {
  'shib-session-id': 'test',
  uid: 'mluukkai',
  hygroupcn: 'grp-oodikone-users;grp-oodikone-basic-users;grp-toska',
  hypersonsisuid: 'hy-hlo-1441871',
}

const overviewQuery = 'year_type=ACADEMIC_YEAR&special_groups=SPECIAL_EXCLUDED&combined_programme='
const calendarYearOverviewQuery = 'year_type=CALENDAR_YEAR&special_groups=SPECIAL_EXCLUDED&combined_programme='

type Series = { name: string; data: number[] }
type PointSeries = { name: string; data: { value: number }[] }

const PROGRAMMES = [
  { code: 'KH50_005', direction: 'after' },
  { code: 'MH50_009', direction: 'before' },
] as const

const overviewSeries = (stats: BasicStats, name: string) => stats.graphStats.find(series => series.name === name)?.data

const cellText = (cell: string | number | Name) =>
  typeof cell === 'object' ? (cell.fi ?? cell.en ?? '') : String(cell)

void describe('Newsletter numbers match the programme overview', () => {
  let app: Express

  beforeAll(async () => {
    app = await initTests()
  }, 120_000)

  describe.each(PROGRAMMES)('$code', ({ code, direction }) => {
    let basicStats: BasicStats
    let graduationStats: ProgrammeGraduationStats
    let calendarYearGraduationStats: ProgrammeGraduationStats
    let closeToGraduation: CloseToGraduationResBody
    let newsletter: NewsletterProgrammeData

    beforeAll(async () => {
      const basicStatsRes = (await request(app)
        .get(`/studyprogrammes/${code}/basicstats?${overviewQuery}`)
        .set(adminHeaders)) as ResponseWithBody<BasicStats>
      const graduationStatsRes = (await request(app)
        .get(`/studyprogrammes/${code}/graduationstats?${overviewQuery}`)
        .set(adminHeaders)) as ResponseWithBody<ProgrammeGraduationStats>
      const calendarYearGraduationStatsRes = (await request(app)
        .get(`/studyprogrammes/${code}/graduationstats?${calendarYearOverviewQuery}`)
        .set(adminHeaders)) as ResponseWithBody<ProgrammeGraduationStats>
      const closeToGraduationRes = (await request(app)
        .get('/close-to-graduation')
        .set(adminHeaders)) as ResponseWithBody<CloseToGraduationResBody>

      basicStats = basicStatsRes.body
      graduationStats = graduationStatsRes.body
      calendarYearGraduationStats = calendarYearGraduationStatsRes.body
      closeToGraduation = closeToGraduationRes.body
      newsletter = (await getNewsletterProgrammeData(code, (await getCloseToGraduationCounts())!))!
    }, 120_000)

    it('has data in the overview to compare against', () => {
      assert.isNotEmpty(basicStats.years)
      assert.isNotEmpty(overviewSeries(basicStats, 'Accepted'))
      assert.isNotEmpty(graduationStats.graduationTimes.medians)
    })

    it('plots the same accepted and graduated counts for the latest years', () => {
      const option = acceptedGraduatedOption(withLatestYears(newsletter.basicStats))
      const series = option.series as PointSeries[]
      const plotted = (name: string) => series.find(series => series.name === name)?.data.map(({ value }) => value)
      const latest = <T>(values: T[] | undefined) => values?.slice(-CHART_YEAR_COUNT)

      assert.deepEqual((option.xAxis as { data: string[] }).data, latest(basicStats.years.map(String)))
      assert.deepEqual(plotted('Accepted'), latest(overviewSeries(basicStats, 'Accepted')))
      assert.deepEqual(plotted('Graduated'), latest(overviewSeries(basicStats, 'Graduated')))
    })

    it('plots the same graduation time breakdown for the latest calendar graduation years', () => {
      const { goal } = calendarYearGraduationStats.graduationTimes
      const medians = calendarYearGraduationStats.graduationTimes.medians.slice(0, CHART_YEAR_COUNT)
      const option = graduationTimesOption(latestGraduationTimes(newsletter.graduationTimesByCalendarYear))
      const series = option.series as Series[]

      assert.strictEqual(newsletter.graduationTimesByCalendarYear.goal, goal)
      assert.deepEqual(
        (option.yAxis as { data: string[] }).data,
        medians.map(({ name }) => name)
      )
      assert.deepEqual(
        series.map(({ data }) => data),
        (['onTime', 'yearOver', 'wayOver'] as const).map(key => medians.map(({ statistics }) => statistics[key]))
      )
    })

    it(`lists the same programmes before or after (${direction}) with the same yearly counts`, () => {
      const table = newsletter.programmesBeforeOrAfter
      const overviewRows = graduationStats.programmesBeforeOrAfterTableStats ?? []

      assert.strictEqual(table?.direction, direction)
      assert.deepEqual(
        table?.titles,
        graduationStats.programmesBeforeOrAfterTitles.map(String).filter(title => title !== 'Id')
      )
      assert.strictEqual(table?.rows.length, overviewRows.length)

      const latex = latexProgrammesBeforeOrAfter(table)
      for (const [programmeCode, _id, ...cells] of overviewRows) {
        const row = [programmeCode, ...cells].map(cellText).map(escapeLatex).join(' & ')
        assert.include(latex, `${row} \\\\`)
      }
    })

    it('shows the same cancelled count as the overview for the latest year', () => {
      const latestIndex = basicStats.years.length - 1

      assert.deepEqual(newsletter.cancelled, {
        year: String(basicStats.years[latestIndex]),
        count: overviewSeries(basicStats, 'Cancelled')?.[latestIndex] ?? 0,
      })
    })

    it('shows the same close to graduation count as the close to graduation page', () => {
      const students = [...closeToGraduation.bachelor, ...closeToGraduation.masterAndLicentiate]

      assert.strictEqual(
        newsletter.closeToGraduation,
        students.filter(student => student.programme.code === code).length
      )
    })
  })
})
