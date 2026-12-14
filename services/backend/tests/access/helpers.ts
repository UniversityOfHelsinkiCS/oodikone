import { Test } from 'supertest'
import { assert } from 'vitest'

export const noRightsUserHeaders = {
  'shib-session-id': 'test',
  uid: 'no-rights-user',
  displayname: 'No Rights User',
  hygroupcn: 'grp-oodikone-basic-users',
}

export const basicRightsUserHeaders = {
  'shib-session-id': 'test',
  uid: 'basic',
  displayname: 'Basic User',
  hygroupcn: 'grp-oodikone-users',
}

export const adminRightsUserHeaders = {
  'shib-session-id': 'test',
  uid: 'mluukkai',
  displayname: 'Matti Luukkainen',
  hygroupcn: 'grp-oodikone-users',
}

export const facultyStatisticsUserHeaders = {
  'shib-session-id': 'test',
  uid: 'access-test-faculty-only',
  displayname: 'Access Test Faculty Only',
  hygroupcn: 'grp-oodikone-users',
}

export const languageCenterUserHeaders = {
  'shib-session-id': 'test',
  uid: 'access-test-language-center',
  displayname: 'Access Test Language Center',
  hygroupcn: 'grp-oodikone-basic-users;grp-kielikeskus-esihenkilot',
}

export const deanUserHeaders = {
  'shib-session-id': 'test',
  uid: 'access-test-dean',
  displayname: 'Access Test Dean',
  hygroupcn: 'grp-oodikone-users;hy-dekaanit',
}

// Refreshes recompute statistics and get slow when the whole suite shares the database
export const REFRESH_TIMEOUT = 30_000

export const expectStatus = async (req: Test, expected: number) => {
  const res = await req
  assert.strictEqual(
    res.status,
    expected,
    `Got ${res.status} when ${expected} was expected for ${req.method} ${req.url}`
  )
  return res
}

export const expectSuccess = async (req: Test) => {
  const res = await req
  assert.isBelow(res.status, 400, `Got ${res.status} when 2xx or 3xx was expected for ${req.method} ${req.url}`)
  return res
}

export const expectForbidden = (req: Test) => expectStatus(req, 403)
