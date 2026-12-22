# User stories

The stories that E2E and component tests should cover. A test covers a story when it has the story ID as a Playwright
tag, for example `test('…', { tag: ['@CS-03'] }, async () => …)` or the same on a `test.describe`.

- E2E tests check acual data, access rights, URLs and navigation between pages.
- Component tests check UI behaviour such as info boxes, selectors and toggles.
- `@legacy` marks an old E2E test waiting to be replaced. Remove it only when the story has other tests.

Run `npm run test:stories` to count the tests of each story. It fails if a story has no tests or a tag is not listed
here. List the tests of one story with `npm run playwright -- --list --grep @CS-03`.

## Course statistics

| ID      | Story                                          | File                                         |
| ------- | ---------------------------------------------- | -------------------------------------------- |
| `XY-01` | User does some important function in some page | `Feature/function_user_wanted_to_do.spec.ts` |
