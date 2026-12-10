import assert from 'node:assert/strict'
import test from 'node:test'
import {
  adviseFountainBoard, calculateFountain, fountainOutcomes, isFountainValue, valueFountainTotals,
  FOUNTAIN_DEFAULT_VALUES, FOUNTAIN_REFRESH_COST, FOUNTAIN_STRATEGIES, FOUNTAIN_ZERO_VALUES,
} from '../src/engine/fountainCalc.js'

function near(actual, expected, tolerance = 1e-7) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `expected ${expected}, got ${actual}`)
}

test('fixed rank 8 rewards use 90/8/2 and the event doubles quantities only', () => {
  const normal = fountainOutcomes()
  const doubled = fountainOutcomes(true)
  assert.equal(normal.length, 15)
  const weights = { SSR: 0.18, UR: 0.016, LR: 0.004 }
  for (const [i, outcome] of normal.entries()) {
    assert.deepEqual(doubled[i], { ...outcome, quantity: 2 * outcome.quantity })
    assert.equal(outcome.probability, weights[outcome.rarity])
  }
  near(normal.reduce((sum, outcome) => sum + outcome.probability, 0), 1)
  const diamonds = (outcomes) => outcomes.filter((outcome) => outcome.reward === 'diamonds')
    .reduce((sum, outcome) => sum + outcome.quantity * outcome.probability, 0)
  near(diamonds(normal), 13)
  near(diamonds(doubled), 26)
})

test('regular 8-slot results match the calibrated model and retain actual rewards', () => {
  const a = calculateFountain({ values: FOUNTAIN_DEFAULT_VALUES })
  const b = calculateFountain({ values: FOUNTAIN_ZERO_VALUES })
  near(a.singleSlotValue, 17.56)
  for (const [i, strategy] of FOUNTAIN_STRATEGIES.entries()) {
    const totals = a.strategies[strategy][8]
    near(valueFountainTotals(totals, FOUNTAIN_DEFAULT_VALUES), [140.48, 259.56595038, 328.69645723, 331.81923965][i])
    near(totals.cost, FOUNTAIN_REFRESH_COST * totals.refreshes)
    near(totals.netDiamonds, totals.diamonds - totals.cost)
  }
  const first = a.strategies.optimal[8]
  const second = b.strategies.optimal[8]
  near(first.netDiamonds - second.netDiamonds, -11.24154395)
  near(first.rune4 - second.rune4, 0.18118375)
  near(first.rune5 - second.rune5, 0.41388849)
  near(valueFountainTotals(first, FOUNTAIN_DEFAULT_VALUES) - valueFountainTotals(second, FOUNTAIN_DEFAULT_VALUES), 8.93767085)
  near(a.thresholds.optimal[2], 25.47169811)

  const outcomes = fountainOutcomes()
  const board = ['SSR-gold', 'SSR-rune4'].map((id) => outcomes.find((outcome) => outcome.id === id))
  assert.deepEqual(adviseFountainBoard(board, FOUNTAIN_DEFAULT_VALUES, a.thresholds.greedy).refreshIndexes, [])
  assert.deepEqual(adviseFountainBoard(board, FOUNTAIN_DEFAULT_VALUES, a.thresholds.optimal).refreshIndexes, [0, 1])
  assert.deepEqual(adviseFountainBoard(board, FOUNTAIN_DEFAULT_VALUES, a.thresholds.dispatch), { refreshIndexes: [], gain: 0 })
})

test('double rewards and custom valuations keep strategy totals consistent for all board sizes', () => {
  const values = { rune4: 18, gold: 3, orbs: 0.1, shards: 2 }
  const result = calculateFountain({ values, doubled: true })
  for (let size = 1; size <= 10; size++) {
    const available = valueFountainTotals(result.strategies.dispatch[size], values)
    near(available, size * result.singleSlotValue)
    const best = valueFountainTotals(result.strategies.optimal[size], values)
    near(best, result.thresholds.optimal[size] + FOUNTAIN_REFRESH_COST)
    for (const strategy of FOUNTAIN_STRATEGIES) {
      assert.ok(best >= valueFountainTotals(result.strategies[strategy][size], values) - 1e-7)
    }
  }
})

test('invalid item values are rejected, including blank and non-finite inputs', () => {
  for (const value of ['', -1, NaN, Infinity]) {
    assert.equal(isFountainValue(value), false)
    assert.throws(() => calculateFountain({ values: { ...FOUNTAIN_DEFAULT_VALUES, rune4: value } }), RangeError)
  }
})
