import { test, expect } from '../../fixtures'

test('should work', async ({ mount }) => {
  const component = await mount('components/Footer/Footer/Default')
  await expect(component).toContainText('Oodikone')
  await expect(component).toContainText('Build')
  await expect(component).toContainText('Version dev')
})
