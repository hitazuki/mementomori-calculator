export const FOUNTAIN_REFRESH_COST = 20
export const FOUNTAIN_MAX_SLOTS = 10
export const FOUNTAIN_STRATEGIES = ['dispatch', 'greedy', 'lookahead', 'optimal']

export const FOUNTAIN_REWARDS = ['diamonds', 'rune4', 'rune5', 'gold', 'orbs', 'shards']
export const FOUNTAIN_VALUE_FIELDS = ['rune4', 'gold', 'orbs', 'shards']
export const FOUNTAIN_DEFAULT_VALUES = Object.freeze({ rune4: 20, gold: 0, orbs: 0, shards: 0 })
export const FOUNTAIN_ZERO_VALUES = Object.freeze({ ...FOUNTAIN_DEFAULT_VALUES, rune4: 0 })
export const FOUNTAIN_MAX_VALUE = 1_000_000_000

const ranks = [
  { rarity: 'SSR', weight: 90, quantities: [60, 1, 6, 150, 15], rune: 'rune4' },
  { rarity: 'UR', weight: 8, quantities: [100, 1, 8, 500, 25], rune: 'rune5' },
  { rarity: 'LR', weight: 2, quantities: [150, 2, 10, 800, 40], rune: 'rune5' },
]

export function fountainOutcomes(doubled = false) {
  return ranks.flatMap(({ rarity, weight, quantities, rune }) =>
    ['diamonds', rune, 'gold', 'orbs', 'shards'].map((reward, index) => ({
      id: rarity + '-' + reward,
      rarity,
      reward,
      quantity: quantities[index] * (doubled ? 2 : 1),
      probability: weight / 500,
    })),
  )
}

export function isFountainValue(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= FOUNTAIN_MAX_VALUE
}

function unitValues(values) {
  return { ...values, diamonds: 1, rune5: values.rune4 * 2 }
}

function compareSlots(a, b) {
  return a.value - b.value
    || ranks.findIndex(({ rarity }) => rarity === a.rarity) - ranks.findIndex(({ rarity }) => rarity === b.rarity)
    || FOUNTAIN_REWARDS.indexOf(a.reward) - FOUNTAIN_REWARDS.indexOf(b.reward)
}

export function valueFountainTotals(totals, values) {
  const prices = unitValues(values)
  return FOUNTAIN_REWARDS.reduce((sum, reward) => sum + totals[reward] * prices[reward], -totals.cost)
}

const factorials = Array.from({ length: FOUNTAIN_MAX_SLOTS + 1 }, (_, n) => {
  let result = 1
  for (let i = 2; i <= n; i++) result *= i
  return result
})

// Visit each sorted multiset with its multinomial probability. The arrays are reused.
function enumerateBoards(outcomes, size, visit) {
  const board = new Uint8Array(size)
  const prefix = new Float64Array(size + 1)
  function fill(start, length, run, probability) {
    if (length === size) {
      visit(board, prefix, probability)
      return
    }
    for (let index = start; index < outcomes.length; index++) {
      const count = length > 0 && index === start ? run + 1 : 1
      const outcome = outcomes[index]
      board[length] = index
      prefix[length + 1] = prefix[length] + outcome.value
      fill(index, length + 1, count, probability * outcome.probability / count)
    }
  }
  fill(0, 0, 0, factorials[size])
}

function bestRefresh(prefix, thresholds, max = prefix.length - 1) {
  let count = 0
  let gain = 0
  for (let k = 1; k <= max; k++) {
    const candidate = thresholds[k] - prefix[k]
    const tolerance = Math.max(1e-9, 8 * Number.EPSILON * Math.abs(prefix[k]))
    if (candidate > gain + tolerance) {
      gain = candidate
      count = k
    }
  }
  return { count, gain }
}

function boardCount(outcomes, slots) {
  let count = 1
  for (let i = 1; i <= slots; i++) count = count * (outcomes + i - 1) / i
  return count
}

// Solve V = E[max(partial, V - cost)]. Newton steps from E[partial] stay below
// the root. Compute the residual relative to V to avoid subtracting large averages.
function solveUnlimitedValue(probabilities, partialValues, initialValue) {
  let value = initialValue
  for (let iteration = 0; iteration < 64; iteration++) {
    const refreshValue = value - FOUNTAIN_REFRESH_COST
    let nonLoopWeight = 0
    let residual = 0
    for (let i = 0; i < probabilities.length; i++) {
      const partial = partialValues[i]
      const probability = probabilities[i]
      if (partial >= refreshValue) {
        nonLoopWeight += probability
        residual += probability * (partial - value)
      } else {
        residual -= probability * FOUNTAIN_REFRESH_COST
      }
    }
    const next = nonLoopWeight > 0 ? value + residual / nonLoopWeight : value
    if (Math.abs(next - value) <= Math.max(1e-10, 4 * Number.EPSILON * value)) return next
    value = next
  }
  throw new Error('Fountain refresh value did not converge')
}

const emptyStats = () => new Float64Array(FOUNTAIN_REWARDS.length + 1)

function addBoardStats(accumulator, rows, outcomes, board, probability, count) {
  if (count > 0) accumulator.totals[FOUNTAIN_REWARDS.length] += probability
  if (count === board.length) return

  accumulator.nonLoopWeight += probability
  const previous = rows[count]
  for (let i = 0; i < previous.length; i++) {
    accumulator.totals[i] += probability * previous[i]
  }
  for (let i = count; i < board.length; i++) {
    const outcome = outcomes[board[i]]
    accumulator.totals[outcome.rewardIndex] += probability * outcome.quantity
  }
}

function formatStats(row) {
  const rewards = Object.fromEntries(FOUNTAIN_REWARDS.map((reward, i) => [reward, row[i]]))
  const refreshes = row[FOUNTAIN_REWARDS.length]
  const cost = refreshes * FOUNTAIN_REFRESH_COST
  return { ...rewards, refreshes, cost, netDiamonds: rewards.diamonds - cost }
}

export function calculateFountain({ values, doubled = false }) {
  if (!FOUNTAIN_VALUE_FIELDS.every((field) => isFountainValue(values?.[field]))) {
    throw new RangeError('Invalid Fountain of Prayers valuation')
  }
  const prices = unitValues(values)
  const outcomes = fountainOutcomes(doubled).map((outcome) => ({
    ...outcome,
    value: outcome.quantity * prices[outcome.reward],
    rewardIndex: FOUNTAIN_REWARDS.indexOf(outcome.reward),
  })).sort(compareSlots)

  const singleSlotValue = outcomes.reduce((sum, outcome) => sum + outcome.value * outcome.probability, 0)
  const averageRewards = emptyStats()
  for (const outcome of outcomes) {
    averageRewards[outcome.rewardIndex] += outcome.quantity * outcome.probability
  }

  const greedy = Array.from({ length: FOUNTAIN_MAX_SLOTS + 1 }, (_, n) =>
    n === 0 ? 0 : n * singleSlotValue - FOUNTAIN_REFRESH_COST,
  )
  const thresholds = { dispatch: [0], greedy, lookahead: [0], optimal: [0] }
  const policyIds = FOUNTAIN_STRATEGIES.slice(1)
  const rows = Object.fromEntries(FOUNTAIN_STRATEGIES.map((id) => [id, [emptyStats()]]))

  for (let size = 1; size <= FOUNTAIN_MAX_SLOTS; size++) {
    const combinations = boardCount(outcomes.length, size)
    const probabilities = new Float64Array(combinations)
    const partialValues = new Float64Array(combinations)
    let index = 0
    let partialMean = 0
    let oneRefreshMean = 0
    const accumulators = policyIds.map(() => ({ totals: emptyStats(), nonLoopWeight: 0 }))

    enumerateBoards(outcomes, size, (board, prefix, probability) => {
      const total = prefix[size]
      const greedyChoice = bestRefresh(prefix, greedy)
      oneRefreshMean += probability * (total + greedyChoice.gain)
      addBoardStats(accumulators[0], rows.greedy, outcomes, board, probability, greedyChoice.count)
      const partialValue = total + bestRefresh(prefix, thresholds.optimal, size - 1).gain
      probabilities[index] = probability
      partialValues[index] = partialValue
      partialMean += probability * partialValue
      index++
    })

    thresholds.lookahead.push(oneRefreshMean - FOUNTAIN_REFRESH_COST)
    thresholds.optimal.push(solveUnlimitedValue(probabilities, partialValues, partialMean) - FOUNTAIN_REFRESH_COST)
    enumerateBoards(outcomes, size, (board, prefix, probability) => {
      for (let i = 1; i < policyIds.length; i++) {
        const id = policyIds[i]
        const { count } = bestRefresh(prefix, thresholds[id])
        addBoardStats(accumulators[i], rows[id], outcomes, board, probability, count)
      }
    })

    rows.dispatch.push(averageRewards.map((value) => value * size))
    for (let i = 0; i < policyIds.length; i++) {
      const { totals, nonLoopWeight } = accumulators[i]
      rows[policyIds[i]].push(totals.map((value) => value / nonLoopWeight))
    }
  }
  return {
    singleSlotValue,
    thresholds,
    strategies: Object.fromEntries(FOUNTAIN_STRATEGIES.map((id) => [id, rows[id].map(formatStats)])),
  }
}

export function adviseFountainBoard(board, values, thresholds) {
  const prices = unitValues(values)
  const sorted = board.map((outcome, index) => ({
    ...outcome,
    index,
    value: outcome.quantity * prices[outcome.reward],
  })).sort(compareSlots)
  const prefix = [0]
  for (const slot of sorted) prefix.push(prefix.at(-1) + slot.value)
  const { count, gain } = bestRefresh(prefix, thresholds, Math.min(board.length, thresholds.length - 1))
  return { refreshIndexes: sorted.slice(0, count).map((slot) => slot.index), gain }
}
