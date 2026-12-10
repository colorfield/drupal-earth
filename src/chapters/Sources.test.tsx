import { screen } from '@testing-library/react'
import { renderWithData } from '../test-utils'
import { Sources } from './Sources'

test('has three sections', async () => {
  await renderWithData(<Sources />)
  const titles = screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)
  expect(titles).toEqual(['The project', 'Data sources', 'Stack'])
})
test('links to each source, and none that is gone', async () => {
  const { container } = await renderWithData(<Sources />)
  const links = [...container.querySelectorAll('a')].map((link) => link.getAttribute('href'))
  expect(links).toContain('https://www.drupal.org/drupalorg/docs/apis/rest-and-other-apis')
  expect(links).toContain('https://www.drupal.org/project/usage/drupal')
  expect(links).toContain('https://git.drupalcode.org/project/drupal')
  expect(links).toContain('https://github.com/mledoze/countries')
  expect(container).not.toHaveTextContent(/drupalcores\.com|restcountries\.eu/)
})
test('states the date of the snapshot', async () => {
  const { container } = await renderWithData(<Sources />)
  expect(container).toHaveTextContent('1 May 2020')
})
