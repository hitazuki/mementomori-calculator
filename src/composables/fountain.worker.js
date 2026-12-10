import { calculateFountain } from '../engine/fountainCalc.js'

self.onmessage = ({ data: { id, doubled, valuesA, valuesB } }) => {
  try {
    const a = calculateFountain({ doubled, values: valuesA })
    const b = Object.keys(valuesA).every((key) => valuesA[key] === valuesB[key])
      ? a
      : calculateFountain({ doubled, values: valuesB })
    self.postMessage({ id, a, b })
  } catch {
    self.postMessage({ id, failed: true })
  }
}
