import { screen, waitFor, within } from '@testing-library/react'
import { Geography } from '../chapters/Geography'
import { renderWithData } from '../test-utils'
import { GlobeStage } from './GlobeStage'
import { hasWebGL } from './webgl'

vi.mock('./webgl', () => ({ hasWebGL: vi.fn(() => true) }))

const globeModule = vi.hoisted(() => ({ fails: false }))
vi.mock('./Globe', () => ({
  get default() {
    if (globeModule.fails) throw new Error('chunk failed to load')
    return (props: { interactive: boolean }) => (
      <div data-testid="globe" data-interactive={props.interactive} />
    )
  },
}))

const page = (
  <>
    <Geography />
    <GlobeStage />
  </>
)
const ranking = () =>
  within(screen.getByRole('list', { name: 'Contributors by country' })).getAllByRole('listitem')

beforeEach(() => {
  globeModule.fails = false
  vi.mocked(hasWebGL).mockReturnValue(true)
  vi.resetModules()
})

test('shows the globe once its code has loaded', async () => {
  const { container } = await renderWithData(page)
  expect(await screen.findByTestId('globe')).toBeInTheDocument()
  expect(container.ownerDocument.querySelector('[data-globe]')).toBeInTheDocument()
})
test('renders nothing without WebGL, and the page still works', async () => {
  vi.mocked(hasWebGL).mockReturnValue(false)
  await renderWithData(page)
  await waitFor(() => expect(ranking()).toHaveLength(8))
  expect(document.querySelector('[data-globe]')).not.toBeInTheDocument()
  expect(screen.queryByTestId('globe')).not.toBeInTheDocument()
})
test('renders nothing when the globe fails to load, and the page still works', async () => {
  globeModule.fails = true
  const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
  await renderWithData(page)
  await waitFor(() => expect(document.querySelector('[data-globe]')).not.toBeInTheDocument())
  expect(screen.queryByTestId('globe')).not.toBeInTheDocument()
  expect(ranking()).toHaveLength(8)
  errors.mockRestore()
})
