import Stack from '@mui/material/Stack'

import { useEffect, useState } from 'react'

import { courseStatisticsToolTips } from '@/common/InfoToolTips'
import { useLanguage } from '@/components/LanguagePicker/useLanguage'
import { Section } from '@/components/Section'
import type { CourseSearchState } from '@/pages/CourseStatistics'
import { GradeDistributionChart } from '@/pages/CourseStatistics/CourseTab/SingleCourseStats/ResultTabs/tabs/charts/GradeDistributionChart'
import { PassRateChart } from '@/pages/CourseStatistics/CourseTab/SingleCourseStats/ResultTabs/tabs/charts/PassRateChart'
import { ChartSettings } from '@/pages/CourseStatistics/CourseTab/SingleCourseStats/ResultTabs/tabs/settings/ChartSettings'
import { TableSettings } from '@/pages/CourseStatistics/CourseTab/SingleCourseStats/ResultTabs/tabs/settings/TableSettings'
import { AttemptsTable } from '@/pages/CourseStatistics/CourseTab/SingleCourseStats/ResultTabs/tabs/tables/AttemptsTable'
import { StudentsTable } from '@/pages/CourseStatistics/CourseTab/SingleCourseStats/ResultTabs/tabs/tables/StudentsTable'
import { AvailableStats, ProgrammeStats, ViewMode } from '@/types/courseStat'

type ResultTabSettings = {
  isRelative: boolean
  separate: boolean
  showGrades: boolean
  viewMode: ViewMode
}

export const ResultTab = ({
  availableStats,
  datasets,
  initialSettings,
  loading,
  updateSeparate,
  userHasAccessToAllStats,

  toggleOpenAndRegularCourses,
  openOrRegular,
  combineSubstutitions,
  courseCodes,
}: {
  availableStats: AvailableStats
  datasets: (ProgrammeStats | undefined)[]
  initialSettings: { viewMode: ViewMode; separate: boolean }
  loading: boolean
  updateSeparate: (separate: boolean) => void
  userHasAccessToAllStats: boolean

  toggleOpenAndRegularCourses: (state: CourseSearchState) => void
  openOrRegular: CourseSearchState
  combineSubstutitions: boolean
  courseCodes: string[]
}) => {
  'use memo'
  const { getTextIn } = useLanguage()
  const [settings, setSettings] = useState<ResultTabSettings>({
    isRelative: false,
    separate: initialSettings.separate,
    showGrades: false,
    viewMode: initialSettings.viewMode,
  })

  useEffect(() => {
    setSettings({ ...settings, separate: initialSettings.separate, viewMode: initialSettings.viewMode })
  }, [initialSettings])

  const toggleShowGrades = (showGrades: boolean) => {
    setSettings({ ...settings, showGrades })
  }

  const toggleSeparate = (separate: boolean) => {
    setSettings({ ...settings, separate })
    updateSeparate(separate)
  }

  return (
    <>
      <Section
        cypress={settings.viewMode === 'STUDENTS' ? 'StudentStatistics' : 'AttemptStatistics'}
        infoBoxContent={getTextIn(courseStatisticsToolTips.tables[settings.viewMode]) ?? ''}
        isLoading={loading}
        title={settings.viewMode === 'STUDENTS' ? 'Student statistics' : 'Attempt statistics'}
      >
        <Stack gap={2}>
          <TableSettings
            availableStats={availableStats}
            onSeparateChange={toggleSeparate}
            onShowGradesChange={toggleShowGrades}
            openOrRegular={openOrRegular}
            separate={settings.separate}
            showGrades={settings.showGrades}
            toggleOpenAndRegularCourses={toggleOpenAndRegularCourses}
          />
          {datasets
            .filter(data => data !== undefined)
            .map(data => (
              <div key={data.name}>
                {settings.viewMode === 'STUDENTS' ? (
                  <StudentsTable
                    combineSubstitutions={combineSubstutitions}
                    courseCodes={courseCodes}
                    data={data}
                    openOrRegular={openOrRegular}
                    separate={settings.separate}
                    showGrades={settings.showGrades}
                    userHasAccessToAllStats={userHasAccessToAllStats}
                  />
                ) : (
                  <AttemptsTable
                    combineSubstitutions={combineSubstutitions}
                    courseCodes={courseCodes}
                    data={data}
                    openOrRegular={openOrRegular}
                    separate={settings.separate}
                    showGrades={settings.showGrades}
                    userHasAccessToAllStats={userHasAccessToAllStats}
                  />
                )}
              </div>
            ))}
        </Stack>
      </Section>
      {settings.showGrades ? (
        <Section
          cypress="GradeDistribution"
          infoBoxContent={getTextIn(courseStatisticsToolTips.gradeDistribution) ?? ''}
          isLoading={loading}
          title="Grade distribution"
        >
          <ChartSettings
            isRelative={settings.isRelative}
            setIsRelative={isRelative => setSettings({ ...settings, isRelative })}
          />
          {datasets
            .filter(data => data !== undefined)
            .map(data => (
              <GradeDistributionChart
                data={data}
                isRelative={settings.isRelative}
                key={data.name}
                userHasAccessToAllStats={userHasAccessToAllStats}
                viewMode={settings.viewMode}
              />
            ))}
        </Section>
      ) : (
        <Section
          cypress={settings.viewMode === 'STUDENTS' ? 'PassRateStudents' : 'PassRateAttempts'}
          infoBoxContent={getTextIn(courseStatisticsToolTips.passRate[settings.viewMode]) ?? ''}
          isLoading={loading}
          title="Pass rate"
        >
          <ChartSettings
            isRelative={settings.isRelative}
            setIsRelative={isRelative => setSettings({ ...settings, isRelative })}
          />
          {datasets
            .filter(data => data !== undefined)
            .map(data => {
              data.stats.sort((a, b) => a.code - b.code) // Needs to be sorted ASC so that years on the barchart go from left to right
              return (
                <PassRateChart
                  data={data}
                  isRelative={settings.isRelative}
                  key={data.name}
                  userHasAccessToAllStats={userHasAccessToAllStats}
                  viewMode={settings.viewMode}
                />
              )
            })}
        </Section>
      )}
    </>
  )
}
