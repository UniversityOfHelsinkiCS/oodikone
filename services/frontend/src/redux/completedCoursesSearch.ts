import { RTKApi } from '@/apiConnection'
import type {
  CompletedCoursesReq,
  CompletedCoursesRes,
  CreateCompletedCoursesSearchReq,
  SavedCompletedCoursesSearch,
} from '@oodikone/shared/routes/completedCoursesOfStudents'

const completedCoursesSearchApi = RTKApi.injectEndpoints({
  endpoints: builder => ({
    getCompletedCourses: builder.query<CompletedCoursesRes, CompletedCoursesReq>({
      query: ({ courseCodes, studentNumbers }) => ({
        url: '/completedcoursessearch',
        method: 'POST',
        body: { courseCodes, studentNumbers },
      }),
    }),
    getSavedCompletedCoursesSearches: builder.query<SavedCompletedCoursesSearch[], void>({
      query: () => '/completedcoursessearch/searches',
      providesTags: ['CompletedCoursesSearchList'],
    }),
    getSavedCompletedCoursesSearch: builder.query<SavedCompletedCoursesSearch, { id: string }>({
      query: ({ id }) => `/completedcoursessearch/searches/${id}`,
      providesTags: ['CompletedCoursesSearchList'],
    }),
    createCompletedCoursesSearch: builder.mutation<SavedCompletedCoursesSearch, CreateCompletedCoursesSearchReq>({
      query: ({ courseCodes, studentNumbers, name }) => ({
        url: '/completedcoursessearch/searches',
        method: 'POST',
        body: { courseCodes, studentNumbers, name },
      }),
      invalidatesTags: ['CompletedCoursesSearchList'],
    }),
    updateCompletedCoursesSearch: builder.mutation<SavedCompletedCoursesSearch, CompletedCoursesReq & { id: string }>({
      query: ({ id, courseCodes, studentNumbers }) => ({
        url: `/completedcoursessearch/searches/${id}`,
        method: 'PUT',
        body: { courseCodes, studentNumbers },
      }),
      invalidatesTags: ['CompletedCoursesSearchList'],
    }),
    deleteCompletedCoursesSearch: builder.mutation<string, { id: string }>({
      query: ({ id }) => ({
        url: `/completedcoursessearch/searches/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['CompletedCoursesSearchList'],
    }),
  }),
})

export const {
  useGetCompletedCoursesQuery,
  useGetSavedCompletedCoursesSearchesQuery,
  useGetSavedCompletedCoursesSearchQuery,
  useCreateCompletedCoursesSearchMutation,
  useUpdateCompletedCoursesSearchMutation,
  useDeleteCompletedCoursesSearchMutation,
} = completedCoursesSearchApi
