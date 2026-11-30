import { Outlet, useLocation } from 'react-router'

import { AccessDeniedMessage } from '@/components/Routes/AccessDeniedMessage'
import { useGetAuthorizedUserQuery } from '@/redux/auth'
import { checkUserAccess, getFullStudyProgrammeRights, hasFullAccessToTeacherData } from '@/util/access'
import { Role } from '@oodikone/shared/types'

interface ProtectedRouteProps {
  requiredRoles?: Role[]
  requireUserHasRights?: boolean
}

export const ProtectedRoute = ({ requiredRoles = [], requireUserHasRights = false }: ProtectedRouteProps) => {
  const { iamGroups, isAdmin, programmeRights, roles } = useGetAuthorizedUserQuery()
  const location = useLocation()
  const fullSisuAccessRoutes = [
    'populations',
    'students',
    'custompopulation',
    'study-programme',
    'coursepopulation',
    'coursestatistics',
  ]

  const hasAccessToRoute = () => {
    if (isAdmin) return true
    const hasRequiredRoles = requiredRoles.length > 0 ? checkUserAccess(requiredRoles, roles) : true
    const hasRequiredRights = requireUserHasRights ? programmeRights.length > 0 : true
    if (fullSisuAccessRoutes.some(route => location.pathname.includes(route))) {
      return hasRequiredRoles || hasRequiredRights
    }
    if (location.pathname.includes('languagecenterview')) {
      return iamGroups.includes('grp-kielikeskus-esihenkilot')
    }

    if (location.pathname.includes('/close-to-graduation')) {
      const fullStudyProgrammeRights = getFullStudyProgrammeRights(programmeRights)
      return fullStudyProgrammeRights.length > 0 || hasRequiredRoles
    }

    if (location.pathname.includes('teachers')) {
      return hasRequiredRoles || hasFullAccessToTeacherData(roles, iamGroups)
    }

    return hasRequiredRoles && hasRequiredRights
  }

  if (!hasAccessToRoute()) {
    return <AccessDeniedMessage />
  }

  return <Outlet />
}
