import { createColumnHelper, TableOptions } from '@tanstack/react-table'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { TableHeaderWithTooltip } from '@/components/common/TableHeaderWithTooltip'
import { TotalsDisclaimer } from '@/components/common/TotalsDisclaimer'
import { OodiTable } from '@/components/OodiTable'
import { OodiTableExcelExport } from '@/components/OodiTable/excelExport'
import { CourseSearchState } from '@/pages/CourseStatistics'
import { ObfuscatedCell } from '@/pages/CourseStatistics/CourseTab/SingleCourseStats/ResultTabs/tabs/tables/ObfuscatedCell'
import { TimeCell } from '@/pages/CourseStatistics/CourseTab/SingleCourseStats/ResultTabs/tabs/tables/TimeCell'
import {
  formatPercentage,
  getGradeColumns,
  resolveGrades,
} from '@/pages/CourseStatistics/CourseTab/SingleCourseStats/ResultTabs/tabs/tables/util'
import { FormattedStats, ProgrammeStats } from '@/types/courseStat'
import { queryParamsToString } from '@/util/queryparams'

type TableData = {
  name: string
  code: number
  totalStudents: number
  passed: number
  failed: number
  enrolledNoGrade?: number
  passRate: string
  failRate: string
  grades: Record<string, number>
  rowObfuscated?: boolean
}

const getTableData = (stats: FormattedStats[]): TableData[] => {
  return stats.map(stat => ({
    name: stat.name,
    code: stat.code,
    totalStudents: stat.students.total,
    passed: stat.students.totalPassed,
    failed: stat.students.totalFailed,
    enrolledNoGrade: stat.students.enrolledStudentsWithNoGrade,
    passRate: formatPercentage(stat.students.passRate * 100),
    failRate: formatPercentage(stat.students.failRate * 100),
    grades: stat.students.grades,
    rowObfuscated: stat.rowObfuscated,
  }))
}

export const StudentsTable = ({
  data: { stats },
  separate,
  showGrades,
  userHasAccessToAllStats,

  openOrRegular,
  combineSubstitutions,
  courseCodes,
}: {
  data: ProgrammeStats
  separate: boolean
  showGrades: boolean
  userHasAccessToAllStats: boolean

  openOrRegular: CourseSearchState
  combineSubstitutions: boolean
  courseCodes: string[]
}) => {
  'use memo'
  const [columnVisibility, setColumnVisibility] = useState<Record<string, boolean>>({})

  const showPopulation = useCallback(
    (yearCode: number) => {
      const queryObject = {
        from: yearCode,
        to: yearCode,
        courses: courseCodes,
        separate,
        unifyCourses: openOrRegular,
        substitutions: combineSubstitutions,
      }
      const searchString = queryParamsToString(queryObject)
      return `/coursepopulation?${searchString}`
    },
    [courseCodes, separate, openOrRegular]
  )

  const data = useMemo(() => getTableData(stats), [stats])
  const gradeKeys = useMemo(() => resolveGrades(stats).map(({ key }) => key), [stats])
  const excelData = useMemo(
    () =>
      data.map(({ grades, ...rest }) => ({
        ...rest,
        ...Object.fromEntries(gradeKeys.map(key => [key, grades[key] ?? 0])),
      })),
    [data, gradeKeys]
  )
  const exportColumnKeys = useMemo(
    () => ['name', 'totalStudents', 'passed', 'failed', ...gradeKeys, 'enrolledNoGrade', 'passRate', 'failRate'],
    [gradeKeys]
  )

  useEffect(() => {
    setColumnVisibility(prev => {
      const updatedVisibility: Record<string, boolean> = { ...prev }

      resolveGrades(stats)
        .map(({ key }) => `grades.${key}`)
        .forEach(key => {
          updatedVisibility[key] = showGrades
        })

      updatedVisibility.passed = !showGrades
      updatedVisibility.failed = !showGrades

      return {
        ...updatedVisibility,
        name: true,
        totalStudents: true,
        enrolledNoGrade: true,
        passRate: true,
        failRate: true,
      }
    })
  }, [showGrades, stats])

  const columnHelper = createColumnHelper<TableData>()
  const ooditable_columns = useMemo(
    () => [
      columnHelper.accessor('name', {
        header: 'Time',
        cell: ctx => (
          <TimeCell
            href={showPopulation(ctx.row.original.code)}
            isEmptyRow={ctx.row.original.totalStudents === 0}
            name={ctx.getValue()}
            userHasAccessToAllStats={userHasAccessToAllStats}
          />
        ),
        sortingFn: (rowA, rowB) => rowB.original.code - rowA.original.code,
      }),
      columnHelper.accessor('totalStudents', {
        header: _ => (
          <TableHeaderWithTooltip
            header="Total students"
            tooltipText="Total count of students, including enrolled students with no grade"
          />
        ),
        cell: ctx => (ctx.row.original.rowObfuscated ? <ObfuscatedCell /> : ctx.getValue() || 0),
      }),
      columnHelper.accessor('passed', {
        header: 'Passed',
        cell: ctx => (ctx.row.original.rowObfuscated ? <ObfuscatedCell /> : ctx.getValue() || 0),
      }),
      columnHelper.accessor('failed', {
        header: _ => (
          <TableHeaderWithTooltip
            header="Failed"
            tooltipText="Students, who have received a failing grade for the **course unit** (**opintojakso**). Failing a related **assessment item** (**arviointikohde**) such as an exam might not mark the entire course unit as failed."
          />
        ),
        cell: ctx => (ctx.row.original.rowObfuscated ? <ObfuscatedCell /> : ctx.getValue() || 0),
      }),
      ...getGradeColumns<TableData>(resolveGrades(stats)),
      columnHelper.accessor('enrolledNoGrade', {
        header: _ => (
          <TableHeaderWithTooltip
            header="Enrolled, no grade"
            tooltipText="Total count of students with a valid enrollment and no passing or failing grade"
          />
        ),
        cell: ctx => (ctx.row.original.rowObfuscated ? <ObfuscatedCell /> : ctx.getValue()),
      }),
      columnHelper.accessor('passRate', {
        header: _ => (
          <TableHeaderWithTooltip
            header="Pass rate"
            tooltipText="Includes students who have completed the course with a passing grade"
          />
        ),
        cell: ctx => (ctx.row.original.rowObfuscated ? <ObfuscatedCell /> : ctx.getValue()),
      }),
      columnHelper.accessor('failRate', {
        header: _ => (
          <TableHeaderWithTooltip header="Fail rate" tooltipText="Includes everything but the passing students" />
        ),
        cell: ctx => (ctx.row.original.rowObfuscated ? <ObfuscatedCell /> : ctx.getValue()),
      }),
    ],
    [showPopulation, stats, userHasAccessToAllStats]
  )

  const ooditable_table: Partial<TableOptions<TableData>> = {
    enableSortingRemoval: false,
    initialState: {
      sorting: [{ id: 'name', desc: false }],
    },
    state: { columnVisibility },
    onColumnVisibilityChange: setColumnVisibility,
  }

  return (
    <>
      <OodiTable
        columns={ooditable_columns}
        data={data}
        options={ooditable_table}
        toolbarContent={<OodiTableExcelExport data={excelData} exportColumnKeys={exportColumnKeys} />}
      />
      <TotalsDisclaimer userHasAccessToAllStats={userHasAccessToAllStats} />
    </>
  )
}
