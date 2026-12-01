import { RTKApi } from '@/apiConnection'
import type { Newsletter as NewsletterModel } from '@oodikone/shared/models/kone'

type SerializedBuffer = { type: 'Buffer'; data: number[] }

export type Newsletter = Omit<NewsletterModel, 'pdf'> & { pdf: SerializedBuffer }

export type NewsletterPayload = Pick<Newsletter, 'title' | 'programmeCodes'>

const newsletterApi = RTKApi.injectEndpoints({
  endpoints: builder => ({
    getNewsletters: builder.query<Newsletter[], void>({
      query: () => ({ url: 'newsletter' }),
      providesTags: ['Newsletters'],
    }),
    getNewsletter: builder.query<Newsletter, number>({
      query: id => ({ url: `newsletter/${id}` }),
      providesTags: ['Newsletters'],
    }),
    getFacultyProgrammeCodes: builder.query<string[], string>({
      query: facultyCode => ({ url: `newsletter/faculties/${facultyCode}/programmes` }),
    }),
    createNewsletter: builder.mutation<Newsletter, NewsletterPayload>({
      query: body => ({ url: 'newsletter', method: 'POST', body }),
      invalidatesTags: ['Newsletters'],
    }),
    updateNewsletter: builder.mutation<Newsletter, NewsletterPayload & Pick<Newsletter, 'id'>>({
      query: ({ id, ...body }) => ({ url: `newsletter/${id}`, method: 'PUT', body }),
      invalidatesTags: ['Newsletters'],
    }),
    regenerateNewsletter: builder.mutation<Newsletter, number>({
      query: id => ({ url: `newsletter/${id}/regenerate`, method: 'POST' }),
      invalidatesTags: ['Newsletters'],
    }),
    deleteNewsletter: builder.mutation<void, number>({
      query: id => ({ url: `newsletter/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Newsletters'],
    }),
  }),
})

export const {
  useGetNewslettersQuery,
  useGetNewsletterQuery,
  useGetFacultyProgrammeCodesQuery,
  useCreateNewsletterMutation,
  useUpdateNewsletterMutation,
  useRegenerateNewsletterMutation,
  useDeleteNewsletterMutation,
} = newsletterApi
