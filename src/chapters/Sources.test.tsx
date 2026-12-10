import { screen } from '@testing-library/react'
import { renderWithData } from '../test-utils'
import { Sources } from './Sources'

test('has three sections', async () => {
  await renderWithData(<Sources />)
  const titles = screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)
  expect(titles).toEqual(['The project', 'Data sources', 'Stack'])
})
test('links to the sources that still exist, and only names those that are gone', async () => {
  const { container } = await renderWithData(<Sources />)
  const links = [...container.querySelectorAll('a')].map((link) => link.getAttribute('href'))
  expect(links).toContain('https://www.drupal.org/drupalorg/docs/apis/rest-and-other-apis')
  expect(links).toContain('https://www.drupal.org/project/usage/drupal')
  expect(links.filter((href) => /drupalcores\.com|restcountries\.eu/.test(href ?? ''))).toEqual([])
  expect(container).toHaveTextContent('drupalcores.com')
  expect(container).toHaveTextContent('restcountries.eu')
  expect(container).toHaveTextContent('no longer online')
})
test('states the date of the snapshot', async () => {
  const { container } = await renderWithData(<Sources />)
  expect(container).toHaveTextContent('1 May 2020')
})
