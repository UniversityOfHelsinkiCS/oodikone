# Access tests

These tests check who can call each backend endpoint. Each file covers one route file in `src/routes`. Each test calls an
endpoint as one of the test users in `helpers.ts` and asserts the status code, or what data the user gets back.

Run them against the anonymized test environment:

```sh
npm run oodikone:test
npm run test:access --prefix services/backend
```

## Test users

All users are defined in `helpers.ts` and identified by shibboleth headers. The first header set seen for a username is
cached for the whole test file, so give each test user its own `uid`.

| Column       | `uid`                         | IAM groups                                             | What it has                                                       |
| ------------ | ----------------------------- | ------------------------------------------------------ | ----------------------------------------------------------------- |
| Admin        | `mluukkai`                    | `grp-oodikone-users`                                   | Admin role in the test user database, full access to student data |
| Prog. rights | `basic`                       | `grp-oodikone-users`                                   | Full rights to KH50_001 and MH50_001, facultyStatistics role      |
| courseStats  | `no-rights-user`              | `grp-oodikone-basic-users`                             | courseStatistics role, no programme rights                        |
| facultyStats | `access-test-faculty-only`    | `grp-oodikone-users`                                   | facultyStatistics role, no programme rights                       |
| Dean         | `access-test-dean`            | `grp-oodikone-users;hy-dekaanit`                       | Full teacher access                                               |
| Lang. centre | `access-test-language-center` | `grp-oodikone-basic-users;grp-kielikeskus-esihenkilot` | Language centre view                                              |
| No login     | –                             | –                                                      | No shibboleth headers                                             |

Only test a user where it can change the result. The dean and language centre users are tested only on their own pages
(teachers, language centre statistics). The facultyStatistics-only user is tested only where programme rights could
change the result (course statistics, course population, close to graduation).

## How the matrix was made

The matrix below was written by hand from the tests in this folder, not generated from code:

1. Every endpoint in `src/routes` was listed, grouped by its route file.
2. For each endpoint and test user, the cell records what the tests in this folder assert:
   - **Yes**: the user is allowed.
   - **Own**: allowed, but limited to the user's own rights or records (own programmes, own students, own saved
     searches, own pins). Other users' records give 404 or are filtered out.
   - **No**: refused with 403 or 404, or given `null`/no data.
   - **–**: no test covers this user on this endpoint, so the result is unknown, not refused.
3. An asterisk (`*`) marks a cell that is covered only by a functional test in `tests/api`, not by an access test.
4. Notes say why a cell differs from what you might expect, and which cases are still `it.todo` because no test user
   with that role exists (fullSisuAccess without admin, teachers, studyGuidanceGroups).

Update the matrix by hand when you add, remove or change an access test.

## Known gaps

- **Todos** (`it.todo`): fullSisuAccess on faculties and programme overview updates, the teachers role on teacher
  statistics, and the studyGuidanceGroups role on close to graduation and study guidance groups.
- **Untested on purpose**:
  - Admin on most updater endpoints, since for an admin they would schedule updates or wipe redis.
  - `POST /feedback/email` and `GET /health`.

## Known mismatches

Places where the backend, the frontend and `documentation/access_rights.md` disagree:

- **Faculties for fullSisuAccess**: `access_rights.md`, the frontend route and the navigation bar give Faculties to
  fullSisuAccess, but every `/faculties/:id/*` stats endpoint requires the facultyStatistics role. A fullSisuAccess
  user without that role can open the page but gets 403 for all statistics.
- **Completed courses for programme rights**: `access_rights.md`, the navigation bar and the backend allow users with
  programme rights, but the frontend route requires the fullSisuAccess, courseStatistics or studyGuidanceGroups role.
  A user with only programme rights sees the menu item but gets Access Denied.

## Access matrix

### banners.ts

Tests: `banners.test.ts`

| Path                  | Admin | Prog. rights | courseStats | facultyStats | Dean | Lang. centre | No login | Note                            |
| --------------------- | :---: | :----------: | :---------: | :----------: | :--: | :----------: | :------: | ------------------------------- |
| `GET /banners`        |   –   |      –       |     Yes     |      –       |  –   |      –       |    –     |                                 |
| `GET /banners/all`    |  Yes  |      No      |     No      |      –       |  –   |      –       |    –     | Admin must also be in grp-toska |
| `POST /banners/new`   |   –   |      No      |     No      |      –       |  –   |      –       |    –     |                                 |
| `PUT /banners/update` |   –   |      No      |     No      |      –       |  –   |      –       |    –     |                                 |

### closeToGraduation.ts

Tests: `closeToGraduation.test.ts`

| Path                       | Admin | Prog. rights | courseStats | facultyStats | Dean | Lang. centre | No login | Note                           |
| -------------------------- | :---: | :----------: | :---------: | :----------: | :--: | :----------: | :------: | ------------------------------ |
| `GET /close-to-graduation` |  Yes  |     Yes      |     No      |      No      |  –   |      –       |    –     | Todo: studyGuidanceGroups role |

### completedCoursesSearch.ts

Tests: `completedCoursesSearch.test.ts`

| Path                                          | Admin | Prog. rights | courseStats | facultyStats | Dean | Lang. centre | No login | Note                                                                       |
| --------------------------------------------- | :---: | :----------: | :---------: | :----------: | :--: | :----------: | :------: | -------------------------------------------------------------------------- |
| `POST /completedcoursessearch`                |  Yes  |     Own      |     Own     |      –       |  –   |      –       |    No    | Returns only students the user has rights to; others are discarded         |
| `GET /completedcoursessearch/searches`        |  Own  |     Own      |     Own     |      –       |  –   |      –       |    No    | Lists only own searches, also for admin                                    |
| `GET /completedcoursessearch/searches/:id`    |  Yes  |     Own      |     Own     |      –       |  –   |      –       |    No    | Admin can read anyone's search; others get 404 for searches they don't own |
| `POST /completedcoursessearch/searches`       |  Yes  |     Yes      |     Yes     |      –       |  –   |      –       |    No    |                                                                            |
| `PUT /completedcoursessearch/searches/:id`    |  Own  |     Own      |     Own     |      –       |  –   |      –       |    No    | Own search only, also for admin; others get 404                            |
| `DELETE /completedcoursessearch/searches/:id` |  Own  |     Own      |     Own     |      –       |  –   |      –       |    No    | Own search only, also for admin; others get 404                            |

### courseExclusions.ts

Tests: `courses.test.ts`

| Path                        | Admin | Prog. rights | courseStats | facultyStats | Dean | Lang. centre | No login | Note                |
| --------------------------- | :---: | :----------: | :---------: | :----------: | :--: | :----------: | :------: | ------------------- |
| `POST /course-exclusions`   |   –   |     Own      |     No      |      –       |  –   |      –       |    –     | Own programmes only |
| `DELETE /course-exclusions` |   –   |     Own      |     No      |      –       |  –   |      –       |    –     | Own programmes only |

### courses.ts

Tests: `courses.test.ts`

| Path                     | Admin | Prog. rights | courseStats | facultyStats | Dean | Lang. centre | No login | Note                                                 |
| ------------------------ | :---: | :----------: | :---------: | :----------: | :--: | :----------: | :------: | ---------------------------------------------------- |
| `GET /coursesmulti`      |   –   |      –       |     Yes     |      –       |  –   |      –       |    No    |                                                      |
| `GET /courseyearlystats` |  Yes  |     Yes      |     Own     |      No      |  –   |      –       |    –     | Student numbers anonymized for courseStatistics only |
| `GET /coursedetails`     |   –   |      –       |     Yes     |      –       |  –   |      –       |    No    |                                                      |

### customPopulationSearch.ts

Tests: `customPopulationSearch.test.ts`

| Path                                   | Admin | Prog. rights | courseStats | facultyStats | Dean | Lang. centre | No login | Note                                            |
| -------------------------------------- | :---: | :----------: | :---------: | :----------: | :--: | :----------: | :------: | ----------------------------------------------- |
| `GET /custom-population-search`        |  Own  |     Own      |     Own     |      –       |  –   |      –       |    No    | Lists only own searches, also for admin         |
| `POST /custom-population-search`       |  Yes  |     Yes      |     Yes     |      –       |  –   |      –       |    No    |                                                 |
| `PUT /custom-population-search/:id`    |  Own  |     Own      |     Own     |      –       |  –   |      –       |    No    | Own search only, also for admin; others get 404 |
| `DELETE /custom-population-search/:id` |  Own  |     Own      |     Own     |      –       |  –   |      –       |    No    | Own search only, also for admin; others get 404 |

### faculties.ts

Tests: `faculties.test.ts`

| Path                                     | Admin | Prog. rights | courseStats | facultyStats | Dean | Lang. centre | No login | Note                 |
| ---------------------------------------- | :---: | :----------: | :---------: | :----------: | :--: | :----------: | :------: | -------------------- |
| `GET /faculties`                         |   –   |      –       |     Yes     |      –       |  –   |      –       |    –     |                      |
| `GET /faculties/:id/basicstats`          |  Yes  |     Yes      |     No      |      –       |  –   |      –       |    –     | Todo: fullSisuAccess |
| `GET /faculties/:id/thesisstats`         |  Yes  |     Yes      |     No      |      –       |  –   |      –       |    –     | Todo: fullSisuAccess |
| `GET /faculties/:id/creditstats`         |  Yes  |     Yes      |     No      |      –       |  –   |      –       |    –     | Todo: fullSisuAccess |
| `GET /faculties/:id/graduationtimes`     |  Yes  |     Yes      |     No      |      –       |  –   |      –       |    –     | Todo: fullSisuAccess |
| `GET /faculties/:id/progressstats`       |  Yes  |     Yes      |     No      |      –       |  –   |      –       |    –     | Todo: fullSisuAccess |
| `GET /faculties/:id/studentstats`        |  Yes  |     Yes      |     No      |      –       |  –   |      –       |    –     | Todo: fullSisuAccess |
| `GET /faculties/:id/update_basicview`    |  Yes  |      No      |     No      |      –       |  –   |      –       |    –     | Admin only           |
| `GET /faculties/:id/update_progressview` |  Yes  |      No      |     No      |      –       |  –   |      –       |    –     | Admin only           |

### languageCenterData.ts

Tests: `languageCenter.test.ts`

| Path                      | Admin | Prog. rights | courseStats | facultyStats | Dean | Lang. centre | No login | Note                               |
| ------------------------- | :---: | :----------: | :---------: | :----------: | :--: | :----------: | :------: | ---------------------------------- |
| `GET /languagecenterdata` |  Yes  |      No      |     No      |      –       |  –   |     Yes      |    –     | Admin or language centre IAM group |

### newsletter.ts

Tests: `newsletter.test.ts`

| Path                                         | Admin | Prog. rights | courseStats | facultyStats | Dean | Lang. centre | No login | Note       |
| -------------------------------------------- | :---: | :----------: | :---------: | :----------: | :--: | :----------: | :------: | ---------- |
| `GET /newsletter`                            |  Yes  |      No      |     No      |      –       |  –   |      –       |    –     | Admin only |
| `GET /newsletter/faculties/:code/programmes` | Yes\* |      No      |     No      |      –       |  –   |      –       |    –     |            |
| `GET /newsletter/:id/pdf`                    | Yes\* |      No      |     No      |      –       |  –   |      –       |    –     |            |
| `GET /newsletter/:id`                        | Yes\* |      No      |     No      |      –       |  –   |      –       |    –     |            |
| `POST /newsletter`                           | Yes\* |      No      |     No      |      –       |  –   |      –       |    –     |            |
| `PUT /newsletter/:id`                        | Yes\* |      No      |     No      |      –       |  –   |      –       |    –     |            |
| `DELETE /newsletter/:id`                     | Yes\* |      No      |     No      |      –       |  –   |      –       |    –     |            |

### population.ts

Tests: `population.test.ts`, `coursePopulation.test.ts`

| Path                                         | Admin | Prog. rights | courseStats | facultyStats | Dean | Lang. centre | No login | Note                                                                                         |
| -------------------------------------------- | :---: | :----------: | :---------: | :----------: | :--: | :----------: | :------: | -------------------------------------------------------------------------------------------- |
| `GET /populationstatistics`                  |  Yes  |     Own      |     No      |      –       |  –   |      –       |    No    | Own programmes only                                                                          |
| `POST /populationstatisticsbyprogrammecodes` |  Yes  |     Own      |     No      |      –       |  –   |      –       |    No    | Own programmes only                                                                          |
| `POST /populationstatisticsbystudentnumbers` |  Yes  |     Own      |     Own     |      –       |  –   |      –       |    No    | Returns only students the user has rights to; others are discarded                           |
| `GET /populationstatisticsbycourse`          |  Yes  |     Yes      |     Own     |      No      |  –   |      –       |    No    | Obfuscated without provider rights; needs courseStatistics role or programme rights          |
| `GET /populationstatistics/studyprogrammes`  |  Yes  |     Own      |     Own     |      –       |  –   |      –       |    No    | Every programme is listed; filteredProgrammes holds only own programmes, none without rights |

### programmeModules.ts

Tests: `programmeCriteria.test.ts`

| Path                               | Admin | Prog. rights | courseStats | facultyStats | Dean | Lang. centre | No login | Note |
| ---------------------------------- | :---: | :----------: | :---------: | :----------: | :--: | :----------: | :------: | ---- |
| `GET /curriculum-options/:code`    |   –   |      –       |     Yes     |      –       |  –   |      –       |    –     |      |
| `GET /curriculum/:code/:periodIds` |   –   |      –       |     Yes     |      –       |  –   |      –       |    –     |      |

### studyProgrammeCriteria.ts

Tests: `programmeCriteria.test.ts`

| Path                               | Admin | Prog. rights | courseStats | facultyStats | Dean | Lang. centre | No login | Note                                  |
| ---------------------------------- | :---: | :----------: | :---------: | :----------: | :--: | :----------: | :------: | ------------------------------------- |
| `GET /programme-criteria`          |   –   |      –       |     Yes     |      –       |  –   |      –       |    –     |                                       |
| `POST /programme-criteria/courses` |   –   |      No      |     No      |      –       |  –   |      –       |    –     | Full rights to the programme required |
| `POST /programme-criteria/credits` |   –   |      No      |     No      |      –       |  –   |      –       |    –     | Full rights to the programme required |

### students.ts

Tests: `students.test.ts`

| Path                           | Admin | Prog. rights | courseStats | facultyStats | Dean | Lang. centre | No login | Note                                                |
| ------------------------------ | :---: | :----------: | :---------: | :----------: | :--: | :----------: | :------: | --------------------------------------------------- |
| `GET /students`                |  Yes  |     Own      |     Own     |      –       |  –   |      –       |    –     | Search returns only students the user has rights to |
| `GET /students/:studentNumber` |  Yes  |     Own      |     No      |      –       |  –   |      –       |    No    | Unknown student gives 403, not 404                  |

### studyGuidanceGroups.ts

Tests: `studyGuidanceGroups.test.ts`

| Path                                | Admin | Prog. rights | courseStats | facultyStats | Dean | Lang. centre | No login | Note                                                                                                     |
| ----------------------------------- | :---: | :----------: | :---------: | :----------: | :--: | :----------: | :------: | -------------------------------------------------------------------------------------------------------- |
| `GET /studyguidancegroups`          |  Yes  |      No      |     No      |      –       |  –   |      –       |    –     | Todo: studyGuidanceGroups role                                                                           |
| `PUT /studyguidancegroups/:id/tags` |  Own  |      No      |     No      |      –       |  –   |      –       |    –     | Admin passes the role check but can change only own groups; another user's group returns 400. Todo: role |

### studyProgramme.ts

Tests: `studyProgramme.test.ts`

| Path                                                 | Admin | Prog. rights | courseStats | facultyStats | Dean | Lang. centre | No login | Note                                      |
| ---------------------------------------------------- | :---: | :----------: | :---------: | :----------: | :--: | :----------: | :------: | ----------------------------------------- |
| `GET /studyprogrammes/creditstats`                   |  Yes  |     Own      |     No      |      –       |  –   |      –       |    –     | Needs rights to every requested programme |
| `GET /studyprogrammes/:id/basicstats`                |  Yes  |     Own      |     No      |      –       |  –   |      –       |    –     | Combined programme also checked           |
| `GET /studyprogrammes/:id/graduationstats`           |  Yes  |     Own      |     No      |      –       |  –   |      –       |    –     | Combined programme also checked           |
| `GET /studyprogrammes/:id/coursestats`               |  Yes  |     Own      |     No      |      –       |  –   |      –       |    –     | Combined programme also checked           |
| `GET /studyprogrammes/:id/studytrackstats`           |  Yes  |     Own      |     No      |      –       |  –   |      –       |    –     | Combined programme also checked           |
| `GET /studyprogrammes/:id/colorizedtablecoursestats` |  Yes  |     Own      |     No      |      –       |  –   |      –       |    –     |                                           |
| `GET /studyprogrammes/:id/studytracks`               |  Yes  |     Own      |     No      |      –       |  –   |      –       |    –     |                                           |
| `GET /studyprogrammes/:id/update_basicview`          |  Yes  |      No      |     No      |      –       |  –   |      –       |    –     | Admin only; todo: fullSisuAccess          |
| `GET /studyprogrammes/:id/update_studytrackview`     |  Yes  |      No      |     No      |      –       |  –   |      –       |    –     | Admin only; todo: fullSisuAccess          |

### studyProgrammePins.ts

Tests: `studyProgrammePins.test.ts`

| Path                           | Admin | Prog. rights | courseStats | facultyStats | Dean | Lang. centre | No login | Note                                                                           |
| ------------------------------ | :---: | :----------: | :---------: | :----------: | :--: | :----------: | :------: | ------------------------------------------------------------------------------ |
| `GET /study-programme-pins`    |  Own  |     Own      |     Own     |      –       |  –   |      –       |    –     | Own pins only, also for admin                                                  |
| `POST /study-programme-pins`   |   –   |     Yes      |     Yes     |      –       |  –   |      –       |    –     | Any programme can be pinned, even without rights to it; a pin grants no access |
| `DELETE /study-programme-pins` |  Own  |     Own      |     Own     |      –       |  –   |      –       |    –     | Removes only own pins, also for admin                                          |

### tags.ts

Tests: `tags.test.ts`

| Path                           | Admin | Prog. rights | courseStats | facultyStats | Dean | Lang. centre | No login | Note                                                                                   |
| ------------------------------ | :---: | :----------: | :---------: | :----------: | :--: | :----------: | :------: | -------------------------------------------------------------------------------------- |
| `GET /tags/:studyTrack`        |  Yes  |     Own      |     No      |      –       |  –   |      –       |    No    | Own programmes only (null otherwise); personal tags shown only to their owner          |
| `POST /tags`                   |  Yes  |     Own      |     No      |      –       |  –   |      –       |    No    | Own programmes only                                                                    |
| `DELETE /tags`                 |  Yes  |     Own      |     No      |      –       |  –   |      –       |    No    | Own programmes only; owner and programme are read from the stored tag, not the request |
| `GET /studenttags/:studyTrack` |  Yes  |     Own      |     No      |      –       |  –   |      –       |    No    | Own programmes only (null otherwise)                                                   |
| `POST /studenttags`            |  Yes  |     Own      |     No      |      –       |  –   |      –       |    No    | Own programmes only                                                                    |
| `DELETE /studenttags`          |  Yes  |     Own      |     No      |      –       |  –   |      –       |    No    | Own programmes only                                                                    |

### teachers.ts

Tests: `teachers.test.ts`

| Path                           | Admin | Prog. rights | courseStats | facultyStats | Dean | Lang. centre | No login | Note                |
| ------------------------------ | :---: | :----------: | :---------: | :----------: | :--: | :----------: | :------: | ------------------- |
| `GET /teachers`                |  Yes  |      No      |     No      |      –       | Yes  |      –       |    –     |                     |
| `GET /teachers/top`            |  Yes  |      No      |     No      |      –       | Yes  |      –       |    –     |                     |
| `GET /teachers/top/categories` |  Yes  |      No      |     No      |      –       | Yes  |      –       |    –     |                     |
| `GET /teachers/:id`            |  Yes  |      No      |     No      |      –       | Yes  |      –       |    –     |                     |
| `GET /teachers/stats`          |  Yes  |      No      |     No      |      –       | Yes  |      –       |    –     | Todo: teachers role |
| `POST /teachers/top`           |   –   |      –       |     No      |      –       |  No  |      –       |    –     | Admin only          |

### university.ts

Tests: `university.test.ts`

| Path                                 | Admin | Prog. rights | courseStats | facultyStats | Dean | Lang. centre | No login | Note |
| ------------------------------------ | :---: | :----------: | :---------: | :----------: | :--: | :----------: | :------: | ---- |
| `GET /university/allprogressstats`   |   –   |      –       |     Yes     |      –       |  –   |      –       |    No    |      |
| `GET /university/allgraduationstats` |   –   |      –       |     Yes     |      –       |  –   |      –       |    No    |      |

### updater.ts

Tests: `updater.test.ts`

| Path                                         | Admin | Prog. rights | courseStats | facultyStats | Dean | Lang. centre | No login | Note                                                                   |
| -------------------------------------------- | :---: | :----------: | :---------: | :----------: | :--: | :----------: | :------: | ---------------------------------------------------------------------- |
| `GET /updater/update/meta`                   |   –   |      No      |     No      |      –       |  –   |      –       |    –     | Admin not tested: for an admin it would schedule updates or wipe redis |
| `GET /updater/update/students`               |   –   |      No      |     No      |      –       |  –   |      –       |    –     | Admin not tested: for an admin it would schedule updates or wipe redis |
| `POST /updater/update/customlist/:type`      |   –   |      No      |     No      |      –       |  –   |      –       |    –     | Admin not tested: for an admin it would schedule updates or wipe redis |
| `GET /updater/update/programmes`             |   –   |      No      |     No      |      –       |  –   |      –       |    –     | Admin not tested: for an admin it would schedule updates or wipe redis |
| `GET /updater/refresh_redis_cache`           |   –   |      No      |     No      |      –       |  –   |      –       |    –     | Admin not tested: for an admin it would schedule updates or wipe redis |
| `GET /updater/nuke_redis`                    |   –   |      No      |     No      |      –       |  –   |      –       |    –     | Admin not tested: for an admin it would schedule updates or wipe redis |
| `POST /updater/refresh-teacher-leaderboard`  |   –   |      No      |     No      |      –       |  –   |      –       |    –     | Admin not tested: for an admin it would schedule updates or wipe redis |
| `POST /updater/refresh_degree_programmes_v2` |   –   |      No      |     No      |      –       |  –   |      –       |    –     | Admin not tested: for an admin it would schedule updates or wipe redis |
| `POST /updater/refresh_faculties_v2`         |   –   |      No      |     No      |      –       |  –   |      –       |    –     | Admin not tested: for an admin it would schedule updates or wipe redis |
| `POST /updater/refresh_language_center_data` |   –   |      No      |     No      |      –       |  –   |      –       |    –     | Admin not tested: for an admin it would schedule updates or wipe redis |
| `POST /updater/refresh-close-to-graduation`  |   –   |      No      |     No      |      –       |  –   |      –       |    –     | Admin not tested: for an admin it would schedule updates or wipe redis |
| `GET /updater/abort`                         |   –   |      No      |     No      |      –       |  –   |      –       |    –     | Admin not tested: for an admin it would schedule updates or wipe redis |
| `GET /updater/jobs`                          |  Yes  |      No      |     No      |      –       |  –   |      –       |    –     |                                                                        |
| `DELETE /updater/jobs`                       |   –   |      No      |     No      |      –       |  –   |      –       |    –     | Admin not tested: for an admin it would schedule updates or wipe redis |

### users.ts

Tests: `users.test.ts`

| Path                          | Admin | Prog. rights | courseStats | facultyStats | Dean | Lang. centre | No login | Note                                 |
| ----------------------------- | :---: | :----------: | :---------: | :----------: | :--: | :----------: | :------: | ------------------------------------ |
| `GET /users`                  |  Yes  |      No      |     No      |      –       |  –   |      –       |    –     |                                      |
| `GET /users/roles`            |  Yes  |      No      |     No      |      –       |  –   |      –       |    –     |                                      |
| `GET /users/:uid`             |   –   |      No      |     No      |      –       |  –   |      –       |    –     |                                      |
| `POST /users/modify-roles`    |   –   |      No      |     No      |      –       |  –   |      –       |    –     |                                      |
| `GET /users/email/preview`    |  Yes  |      No      |     No      |      –       |  –   |      –       |    –     |                                      |
| `POST /users/email`           |   –   |      No      |     No      |      –       |  –   |      –       |    –     |                                      |
| `POST /users/:uid/elements`   |   –   |      No      |     No      |      –       |  –   |      –       |    –     |                                      |
| `DELETE /users/:uid/elements` |   –   |      No      |     No      |      –       |  –   |      –       |    –     |                                      |
| `POST /users/language`        |   –   |      –       |     Yes     |      –       |  –   |      –       |    –     | Changes only the user's own language |

### Open routes

Tests: `openRoutes.test.ts`

| Path                      | Admin | Prog. rights | courseStats | facultyStats | Dean | Lang. centre | No login | Note                       |
| ------------------------- | :---: | :----------: | :---------: | :----------: | :--: | :----------: | :------: | -------------------------- |
| `GET /changelog`          |   –   |      –       |     Yes     |      –       |  –   |      –       |    No    |                            |
| `GET /providers`          |   –   |      –       |     Yes     |      –       |  –   |      –       |    No    |                            |
| `GET /semesters/codes`    |   –   |      –       |     Yes     |      –       |  –   |      –       |    No    |                            |
| `GET /curriculum-periods` |   –   |      –       |     Yes     |      –       |  –   |      –       |    No    |                            |
| `GET /login`              |   –   |      –       |     Yes     |      –       |  –   |      –       |    No    |                            |
| `POST /feedback/email`    |   –   |      –       |      –      |      –       |  –   |      –       |    –     | Not tested                 |
| `GET /health`             |   –   |      –       |      –      |      –       |  –   |      –       |    –     | Not tested; needs no login |
