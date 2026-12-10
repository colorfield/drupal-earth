import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithData } from '../test-utils'
import { Community } from './Community'

const panel = (title: string) => within(screen.getByRole('region', { name: title }))
const rows = (title: string) => panel(title).getAllByRole('listitem')

test('shows when contributors joined', async () => {
  await renderWithData(<Community />)
  const joined = panel('When contributors joined')
  expect(
    joined.getByRole('img', { name: 'Contributors by the year their account was created' }),
  ).toBeInTheDocument()
  expect(
    joined.getByText('5,419 contributors with a Drupal.org account, by the year it was created.'),
  ).toBeInTheDocument()
})
test('ranks languages', async () => {
  await renderWithData(<Community />)
  expect(rows('Primary language')[0]).toHaveTextContent('01English380')
  expect(rows('Languages spoken')[0]).toHaveTextContent('01English3,837')
})
test('ranks contribution types, all 15 after expanding', async () => {
  await renderWithData(<Community />)
  expect(rows('Contribution types')[0]).toHaveTextContent('01Patches3,216')
  expect(panel('Contribution types').getByText('A contributor can tick several types.')).toBeInTheDocument()
  await userEvent.click(panel('Contribution types').getByRole('button', { name: 'Show all 15' }))
  expect(rows('Contribution types')).toHaveLength(15)
})
test('shows the top 20 industries and says how they were merged', async () => {
  await renderWithData(<Community />)
  expect(rows('Industries')).toHaveLength(20)
  expect(rows('Industries')[0]).toHaveTextContent('01Education252')
  expect(panel('Industries').queryByRole('button', { name: /Show/ })).not.toBeInTheDocument()
  expect(
    panel('Industries').getByText(
      'Top 20 of 2,172 industries. Free-text answers; spellings that differ only by letter case are merged.',
    ),
  ).toBeInTheDocument()
})
test('ranks the DrupalCons attended', async () => {
  await renderWithData(<Community />)
  expect(rows('DrupalCons attended')[0]).toHaveTextContent('01Portland 2013689')
})
