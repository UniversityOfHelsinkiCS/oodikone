import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll, assert } from 'vitest'

import { SpecialGroups } from '@oodikone/shared/types'
import { StudyTrackStats } from '@oodikone/shared/types/studyProgramme'
import {
  CHART_YEAR_COUNT,
  closeToGraduationCancelledOption,
  withLatestStartingYears,
} from '@/services/newsletter/charts'
import { getNewsletterProgrammeData, NewsletterProgrammeData } from '@/services/newsletter/data'
import { redisClient } from '@/services/redis'
import { initTests, ResponseWithBody } from '../utils'

const adminHeaders = {
  'shib-session-id': 'test',
  uid: 'mluukkai',
  hygroupcn: 'grp-oodikone-users;grp-oodikone-basic-users;grp-toska',
  hypersonsisuid: 'hy-hlo-1441871',
}

/** The query the programme overview sends with its default toggles */
const overviewDefaultQuery = 'special_groups=SPECIAL_INCLUDED&combined_programme='

const SPECIAL_GROUPS: SpecialGroups[] = ['SPECIAL_INCLUDED', 'SPECIAL_EXCLUDED']

type Column = 'Close to graduation' | 'Cancelled'

/** Programmes whose test data has students in the column */
const PROGRAMMES: { code: string; column: Column }[] = [
  { code: 'KH50_001', column: 'Cancelled' },
  { code: 'KH50_003', column: 'Cancelled' },
  { code: 'KH30_001', column: 'Close to graduation' },
  { code: 'MH30_001', column: 'Close to graduation' },
]

type Series = { name: string; data: number[] }

const clearCachedStudyTrackStats = async (code: string) => {
  await redisClient.del(SPECIAL_GROUPS.map(specialGroups => `STUDYTRACK_STATS_${code}_${specialGroups}`))
}

/** Reads a programme row cell the way the overview table lays out its columns */
const tableColumn = (table: StudyTrackStats, years: string[], title: Column) => {
  const columnSpans = table.populationTitles.map((_, index) => (index < 2 ? 1 : 2))
  const titleIndex = table.populationTitles.indexOf(title)
  const cellIndex = columnSpans.slice(0, titleIndex).reduce((sum, span) => sum + span, 0)
  return years.map(year => Number(table.mainStatsByYear[year]?.find(row => row[0] === year)?.[cellIndex] ?? 0))
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

void describe('Newsletter close to graduation and cancelled match the starting year table', () => {
  let app: Express

  beforeAll(async () => {
    app = await initTests()
  }, 120_000)

  describe.each(PROGRAMMES)('$code', ({ code, column }) => {
    let table: StudyTrackStats
    let tableYears: string[]
    let newsletter: NewsletterProgrammeData

    beforeAll(async () => {
      await clearCachedStudyTrackStats(code)
      const tableRes = (await request(app)
        .get(`/studyprogrammes/${code}/studytrackstats?${overviewDefaultQuery}`)
        .set(adminHeaders)) as ResponseWithBody<StudyTrackStats>
      table = tableRes.body
      tableYears = table.years.filter(year => year !== 'Total')

      await clearCachedStudyTrackStats(code)
      newsletter = (await getNewsletterProgrammeData(code))!
    }, 120_000)

    it(`has students in the ${column} column to compare`, () => {
      assert.isAbove(sum(tableColumn(table, tableYears, column)), 0)
    })

    it('has the same starting years as the table', () => {
      assert.deepEqual(newsletter.startingYearStats.years, tableYears)
    })

    it('has the same close to graduation count for every starting year', () => {
      assert.deepEqual(
        newsletter.startingYearStats.closeToGraduation,
        tableColumn(table, tableYears, 'Close to graduation')
      )
    })

    it('has the same cancelled count for every starting year', () => {
      assert.deepEqual(newsletter.startingYearStats.cancelled, tableColumn(table, tableYears, 'Cancelled'))
    })

    it('adds up to the Total row of the table', () => {
      const [total] = tableColumn(table, ['Total'], column)
      const counts =
        column === 'Cancelled' ? newsletter.startingYearStats.cancelled : newsletter.startingYearStats.closeToGraduation

      assert.strictEqual(sum(counts), total)
    })

    it('plots the counts of the latest starting years of the table', () => {
      const option = closeToGraduationCancelledOption(withLatestStartingYears(newsletter.startingYearStats))
      const plotted = (name: Column) => (option.series as Series[]).find(series => series.name === name)?.data
      const latestYears = tableYears.slice(-CHART_YEAR_COUNT)

      assert.deepEqual((option.xAxis as { data: string[] }).data, latestYears)
      assert.deepEqual(plotted('Close to graduation'), tableColumn(table, latestYears, 'Close to graduation'))
      assert.deepEqual(plotted('Cancelled'), tableColumn(table, latestYears, 'Cancelled'))
    })
  })
})
