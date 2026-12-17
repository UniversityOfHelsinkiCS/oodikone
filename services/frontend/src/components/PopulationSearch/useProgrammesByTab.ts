import { useGetNonDegreeEducationsQuery, useGetProgrammesQuery } from '@/redux/populations'
import { PopulationstatisticsStudyprogrammesResBody } from '@oodikone/shared/routes/populations'
import { DegreeProgrammeType } from '@oodikone/shared/types'

export type SearchableProgramme = PopulationstatisticsStudyprogrammesResBody['filteredProgrammes'][string]

const isPostgraduateProfessional = (programme: SearchableProgramme) =>
  programme.degreeProgrammeType === DegreeProgrammeType.POSTGRADUATE_PROFESSIONAL

const withCombinedVeterinaryProgramme = (programmes: Record<string, SearchableProgramme>) =>
  (programmes.KH90_001 || programmes.MH90_001) && !Object.keys(programmes).includes('KH90_001+MH90_001')
    ? {
        ...programmes,
        'KH90_001+MH90_001': {
          ...(programmes.KH90_001 ?? {}),
          code: 'KH90_001+MH90_001',
          name: {
            fi: 'Eläinlääketieteen kandiohjelma ja lisensiaatin koulutusohjelma',
            en: "Bachelor's and Degree Programme in Vetenary Medicine",
            sv: 'Kandidats- och Utbildningsprogrammet i veterinärmedicin',
          },
        },
      }
    : programmes

export const useProgrammesByTab = () => {
  const { data, isFetching: isLoadingProgrammes } = useGetProgrammesQuery()
  const { data: nonDegreeEducationData, isFetching: isLoadingNonDegreeEducations } = useGetNonDegreeEducationsQuery()

  const programmes = Object.values(withCombinedVeterinaryProgramme(data?.filteredProgrammes ?? {}))

  return {
    degreeProgrammes: programmes.filter(programme => !isPostgraduateProfessional(programme)),
    nonDegreeEducations: [
      ...programmes.filter(isPostgraduateProfessional),
      ...Object.values(nonDegreeEducationData ?? {}),
    ],
    isLoading: isLoadingProgrammes || isLoadingNonDegreeEducations,
  }
}
