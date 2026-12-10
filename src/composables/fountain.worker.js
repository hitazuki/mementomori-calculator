import { calculateFountain } from '../engine/fountainCalc.js'

self.onmessage = ({ data: { id, doubled, valuesA, valuesB, maxRefreshes } }) => {
  try {
    const a = calculateFountain({ doubled, values: valuesA, maxRefreshes })
    const b = Object.keys(valuesA).every((key) => valuesA[key] === valuesB[key])
      ? a
      : calculateFountain({ doubled, values: valuesB, maxRefreshes })
    self.postMessage({ id, a, b })
  } catch {
    self.postMessage({ id, failed: true })
  }
}
