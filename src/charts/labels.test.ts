import { showsLabel, spreadLabels } from './labels'

test('axis labels are drawn at regular positions, and always at the highlighted one', () => {
  expect([0, 1, 2, 3, 4].filter((i) => showsLabel(i, 2, null))).toEqual([0, 2, 4])
  expect([0, 1, 2, 3, 4].filter((i) => showsLabel(i, 2, 3))).toEqual([0, 3])
})
test('labels that are far apart stay where they are', () => {
  expect(spreadLabels([10, 100], 14, 0, 256)).toEqual([10, 100])
})
test('labels that would overlap are moved apart, within the bounds, in their original order', () => {
  expect(spreadLabels([100, 250, 252, 255], 14, 0, 256)).toEqual([100, 228, 242, 256])
  expect(spreadLabels([255, 100, 250], 14, 0, 256)).toEqual([256, 100, 242])
  expect(spreadLabels([2, 4], 14, 10, 256)).toEqual([10, 24])
})
