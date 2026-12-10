import assert from 'node:assert/strict'
import test from 'node:test'
import {
  adviseFountainBoard, calculateFountain, convertFountainHourlyGold, fountainBoardPolicy,
  fountainOutcomes, isFountainValue, valueFountainTotals,
  FOUNTAIN_DEFAULT_VALUES, FOUNTAIN_GOLD_UNIT, FOUNTAIN_REFRESH_COST, FOUNTAIN_STRATEGIES, FOUNTAIN_ZERO_VALUES,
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

test('gold uses sample quantities and is valued per million, including migrated hourly estimates', () => {
  const gold = fountainOutcomes().filter((outcome) => outcome.reward === 'gold')
  assert.deepEqual(gold.map(({ quantity }) => quantity), [
    183_431_880 / 197, 20_349_600 / 17, 5_916_000 / 4,
  ])
  const expected = gold.reduce((total, outcome) => total + outcome.quantity * outcome.probability, 0)
  const values = { ...FOUNTAIN_ZERO_VALUES, gold: 10 }
  const result = calculateFountain({ values, maxRefreshes: 0 })
  near(result.strategies.dispatch[8].gold, 8 * expected)
  near(result.singleSlotValue, 13 + 10 * expected / FOUNTAIN_GOLD_UNIT)
  const migrated = convertFountainHourlyGold(2)
  near(migrated * expected / FOUNTAIN_GOLD_UNIT, 2 * (0.18 * 6 + 0.016 * 8 + 0.004 * 10))
  const thresholds = [0, 10]
  near(adviseFountainBoard([gold[0]], values, thresholds).gain, 10 - 10 * gold[0].quantity / FOUNTAIN_GOLD_UNIT)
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

test('a zero refresh limit dispatches all quests and positive limits must be whole numbers in range', () => {
  const values = FOUNTAIN_DEFAULT_VALUES
  const result = calculateFountain({ values, maxRefreshes: 0 })
  assert.deepEqual(Object.keys(result.strategies), ['dispatch'])
  near(valueFountainTotals(result.strategies.dispatch[8], values), 140.48)
  assert.equal(result.strategies.dispatch[8].cost, 0)
  for (const maxRefreshes of [-1, 1.5, 31, '15']) {
    assert.throws(() => calculateFountain({ values, maxRefreshes }), RangeError)
  }
})

test('finite DP anticipates the last refresh while the cutoff keeps the unlimited decision', () => {
  const values = FOUNTAIN_DEFAULT_VALUES
  const result = calculateFountain({ values, maxRefreshes: 1 })
  for (let size = 1; size <= 10; size++) {
    assert.deepEqual(result.strategies.finite[size], result.strategies.greedy[size])
    for (const rows of Object.values(result.strategies)) {
      assert.ok(rows[size].refreshes <= 1 + 1e-9)
    }
  }
  const outcomes = fountainOutcomes()
  const board = ['SSR-gold', 'SSR-rune4'].map((id) => outcomes.find((outcome) => outcome.id === id))
  const finite = fountainBoardPolicy(result, 'finite', 1)
  const truncated = fountainBoardPolicy(result, 'truncated', 1)
  const exhausted = fountainBoardPolicy(result, 'truncated', 0)
  assert.deepEqual(adviseFountainBoard(board, values, finite.thresholds).refreshIndexes, [])
  assert.deepEqual(adviseFountainBoard(board, values, exhausted.thresholds).refreshIndexes, [])
  const advice = adviseFountainBoard(board, values, truncated.thresholds, truncated.continuation)
  assert.deepEqual(advice.refreshIndexes, [0, 1])
  near(advice.gain, -4.88)
})

test('both dynamic policies are evaluated with the same 15-refresh budget', () => {
  const values = FOUNTAIN_DEFAULT_VALUES
  const { strategies } = calculateFountain({ values, maxRefreshes: 15 })
  near(valueFountainTotals(strategies.truncated[8], values), 331.65838974)
  near(valueFountainTotals(strategies.finite[8], values), 331.68500100)
  for (let size = 1; size <= 10; size++) {
    const optimal = valueFountainTotals(strategies.finite[size], values)
    for (const rows of Object.values(strategies)) {
      assert.ok(optimal >= valueFountainTotals(rows[size], values) - 1e-7)
      assert.ok(rows[size].refreshes <= 15 + 1e-9)
    }
  }
})
