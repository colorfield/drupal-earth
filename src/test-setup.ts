import '@testing-library/jest-dom/vitest'

// jsdom has no canvas: say so quietly, as a browser without WebGL would, instead of logging "not implemented".
HTMLCanvasElement.prototype.getContext = () => null
