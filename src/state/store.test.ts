import { activeSelection, useStore } from './store'

beforeEach(() => useStore.setState(useStore.getInitialState()))

test('hover wins over the pinned country', () => {
  expect(activeSelection({ hover: null, pinned: 'BE' })).toEqual({ kind: 'country', code: 'BE' })
  expect(activeSelection({ hover: { kind: 'region', name: 'Asia' }, pinned: 'BE' })).toEqual({
    kind: 'region',
    name: 'Asia',
  })
  expect(activeSelection({ hover: null, pinned: null })).toBeNull()
})
test('pinning the pinned country unpins it', () => {
  useStore.getState().togglePin('BE')
  expect(useStore.getState().pinned).toBe('BE')
  useStore.getState().togglePin('BE')
  expect(useStore.getState().pinned).toBeNull()
})
