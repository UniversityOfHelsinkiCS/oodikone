import { RTKApi } from '@/apiConnection'
import { GetTextIn, useLanguage } from '@/components/LanguagePicker/useLanguage'
import { useGetProgrammesQuery } from '@/redux/populations'
import { getCombinedProgrammeName } from '@/util/combinedProgramme'
import { Language } from '@oodikone/shared/language'
import {
  Name,
  ProgrammeModuleWithRelevantAttributes,
  SpecialGroups,
  StudyProgrammeCourse,
  StudyTrackStats,
  YearType,
} from '@oodikone/shared/types'
import { BasicStats, CreditStatsPayload, ProgrammeGraduationStats } from '@oodikone/shared/types/studyProgramme'

const studyProgrammeApi = RTKApi.injectEndpoints({
  endpoints: builder => ({
    getBasicStats: builder.query<
      BasicStats,
      { id: string; yearType: YearType; specialGroups: SpecialGroups; combinedProgramme: string }
    >({
      query: ({ id, yearType, specialGroups, combinedProgramme }) => ({
        url: `/studyprogrammes/${id}/basicstats`,
        params: { yearType, specialGroups, combinedProgramme },
      }),
    }),
    getColorizedTableCourseStats: builder.query<
      any, // TODO: Type
      { id: string }
    >({
      query: ({ id }) => `/studyprogrammes/${id}/colorizedtablecoursestats`,
    }),
    getCreditStats: builder.query<
      CreditStatsPayload,
      { codes: string[]; specialGroups: SpecialGroups; yearType: YearType }
    >({
      query: ({ codes, specialGroups, yearType }) => ({
        url: '/studyprogrammes/creditstats',
        params: { codes, yearType, specialGroups },
      }),
    }),
    getGraduationStats: builder.query<
      ProgrammeGraduationStats,
      { id: string; yearType: YearType; specialGroups: SpecialGroups; combinedProgramme: string }
    >({
      query: ({ id, yearType, specialGroups, combinedProgramme }) => ({
        url: `/studyprogrammes/${id}/graduationstats`,
        params: { yearType, specialGroups, combinedProgramme },
      }),
    }),
    getStudyTrackStats: builder.query<
      StudyTrackStats,
      { id: string; specialGroups: SpecialGroups; combinedProgramme: string }
    >({
      query: ({ id, specialGroups, combinedProgramme }) => ({
        url: `/studyprogrammes/${id}/studytrackstats`,
        params: { specialGroups, combinedProgramme },
      }),
    }),
    getProgrammeCoursesStats: builder.query<
      StudyProgrammeCourse[],
      {
        id: string
        yearType: YearType
        combinedProgramme: string
        fromYearCode: string | number
        toYearCode: string | number
      }
    >({
      query: ({ id, yearType, combinedProgramme, fromYearCode, toYearCode }) => ({
        url: `/studyprogrammes/${id}/coursestats`,
        params: { yearType, combinedProgramme, fromYearCode, toYearCode },
      }),
    }),
    getStudyTracks: builder.query<Record<string, Name | string>, { id: string }>({
      query: ({ id }) => `/studyprogrammes/${id}/studytracks`,
    }),
    updateBasicView: builder.query<
      any, // TODO: Type
      { id: string; combinedProgramme: string }
    >({
      query: ({ id, combinedProgramme }) => ({
        url: `/studyprogrammes/${id}/update_basicview`,
        params: { combinedProgramme },
      }),
    }),
    updateStudyTrackView: builder.query<
      any, // TODO: Type
      { id: string; combinedProgramme: string }
    >({
      query: ({ id, combinedProgramme }) => ({
        url: `/studyprogrammes/${id}/update_studytrackview`,
        params: { combinedProgramme },
      }),
    }),
  }),
  overrideExisting: false,
})

export const {
  useGetBasicStatsQuery,
  useGetColorizedTableCourseStatsQuery,
  useGetCreditStatsQuery,
  useGetGraduationStatsQuery,
  useGetStudyTrackStatsQuery,
  useGetProgrammeCoursesStatsQuery,
  useGetStudyTracksQuery,
  useUpdateBasicViewQuery,
  useUpdateStudyTrackViewQuery,
} = studyProgrammeApi

const getFilteredAndFormattedStudyProgrammes = (
  getTextIn: GetTextIn,
  studyProgrammes: ProgrammeModuleWithRelevantAttributes[]
) => {
  return studyProgrammes
    .filter(studyProgramme => studyProgramme.code.startsWith('KH') || studyProgramme.code.startsWith('MH'))
    .map(studyProgramme => ({
      key: studyProgramme.code,
      value: studyProgramme.code,
      description: studyProgramme.code,
      text: getTextIn(studyProgramme.name),
    }))
}

const getDataForCombined = (studyProgrammes: ProgrammeModuleWithRelevantAttributes[]) => {
  const combinedProgrammeCodes = ['KH90_001', 'MH90_001']
  return studyProgrammes
    .filter(studyProgramme => combinedProgrammeCodes.includes(studyProgramme.code))
    .reduce(
      (acc, studyProgramme) => ({ ...acc, [studyProgramme.code]: studyProgramme.name }),
      {} as Record<string, Name>
    )
}

const getCombinedOptions = (dataForCombined: Record<string, Name>, getTextIn: GetTextIn, language: Language) => {
  if (!dataForCombined.KH90_001 || !dataForCombined.MH90_001) return []

  return [
    {
      key: 'KH90_001+MH90_001',
      value: 'KH90_001+MH90_001',
      description: 'KH90_001+MH90_001',
      text: getCombinedProgrammeName(
        // getTextIn SHOULD never be undefined or null
        getTextIn(dataForCombined?.KH90_001)!,
        getTextIn(dataForCombined?.MH90_001)!,
        language
      ),
    },
  ]
}

/** Returns only newest degree programmes and formats them to be used in Semantic UI dropdown menus */
export const useFilteredAndFormattedStudyProgrammes = () => {
  const { data } = useGetProgrammesQuery()
  const filteredStudyProgrammes = Object.values(data?.filteredProgrammes ?? {})
  const allStudyProgrammes = Object.values(data?.allProgrammes ?? {})
  const { language, getTextIn } = useLanguage()

  const formattedFilteredProgrammes = getFilteredAndFormattedStudyProgrammes(getTextIn, filteredStudyProgrammes)
  const dataForCombinedFiltered = getDataForCombined(filteredStudyProgrammes)
  const combinedOptionsFiltered = getCombinedOptions(dataForCombinedFiltered, getTextIn, language)

  const formattedAllProgrammes = getFilteredAndFormattedStudyProgrammes(getTextIn, allStudyProgrammes)
  const dataForCombinedAll = getDataForCombined(allStudyProgrammes)
  const combinedOptionsAll = getCombinedOptions(dataForCombinedAll, getTextIn, language)

  return {
    filteredProgrammes: [...formattedFilteredProgrammes, ...combinedOptionsFiltered],
    allProgrammes: [...formattedAllProgrammes, ...combinedOptionsAll],
  }
}
