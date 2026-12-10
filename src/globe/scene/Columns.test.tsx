import { act, createRoot, extend } from '@react-three/fiber'
import * as THREE from 'three'
import { Matrix4, type InstancedMesh, type Material, type Object3D, type WebGLRenderer } from 'three'
import { useStore } from '../../state/store'
import { realDataset } from '../../test-data'
import { Columns } from './Columns'

extend(THREE as unknown as Parameters<typeof extend>[0])

/** jsdom has no WebGL: the scene graph is built without ever being drawn. */
function stubRenderer(canvas: HTMLCanvasElement) {
  const nothing = () => {}
  return {
    domElement: canvas,
    render: nothing,
    setSize: nothing,
    setPixelRatio: nothing,
    dispose: nothing,
    forceContextLoss: nothing,
    xr: { addEventListener: nothing, removeEventListener: nothing, setAnimationLoop: nothing },
    shadowMap: {},
    renderLists: { dispose: nothing },
  } as unknown as WebGLRenderer
}

async function mount() {
  const { countries } = realDataset()
  const canvas = document.createElement('canvas')
  const root = createRoot(canvas)
  await root.configure({
    gl: stubRenderer(canvas),
    frameloop: 'never',
    size: { width: 800, height: 600, top: 0, left: 0 },
  })
  const pointingRef = { current: null as string | null }
  const render = (interactive: boolean) =>
    act(async () =>
      root.render(<Columns countries={countries} interactive={interactive} pointingRef={pointingRef} />),
    )
  const store = await render(true)
  return {
    render,
    pointingRef,
    scene: store.getState().scene as Object3D,
    unmount: () => act(async () => root.unmount()),
  }
}

/** The invisible cylinders that take the pointer. */
function hitMesh(scene: Object3D): InstancedMesh | undefined {
  let found: InstancedMesh | undefined
  scene.traverse((object) => {
    const mesh = object as InstancedMesh
    if (mesh.isInstancedMesh && (mesh.material as Material).opacity === 0) found = mesh
  })
  return found
}
const placeOf = (mesh: InstancedMesh | undefined, index: number) => {
  const matrix = new Matrix4()
  mesh!.getMatrixAt(index, matrix)
  return matrix.elements.slice(12, 15).map((value) => Number(value.toFixed(3)))
}

afterEach(() => useStore.setState({ hover: null, pinned: null }))

test('the columns can still be pointed at after the globe has been aside and come back', async () => {
  const { render, scene, unmount } = await mount()
  const placed = placeOf(hitMesh(scene), 0)
  expect(placed).not.toEqual([0, 0, 0])
  await render(false)
  expect(hitMesh(scene)).toBeUndefined()
  await render(true)
  expect(placeOf(hitMesh(scene), 0)).toEqual(placed)
  await unmount()
})
test('a country pointed at on the globe is released when the globe moves aside', async () => {
  const { render, pointingRef, unmount } = await mount()
  pointingRef.current = 'FR'
  await act(async () => useStore.getState().setHover({ kind: 'country', code: 'FR' }))
  await render(false)
  expect(pointingRef.current).toBeNull()
  expect(useStore.getState().hover).toBeNull()
  await unmount()
})
test('a country pointed at in a list is kept when the globe moves aside', async () => {
  const { render, unmount } = await mount()
  await act(async () => useStore.getState().setHover({ kind: 'country', code: 'IN' }))
  await render(false)
  expect(useStore.getState().hover).toEqual({ kind: 'country', code: 'IN' })
  await unmount()
})
