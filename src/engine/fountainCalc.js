export const FOUNTAIN_REFRESH_COST = 20
export const FOUNTAIN_MAX_SLOTS = 10
export const FOUNTAIN_MAX_REFRESHES = 30
export const FOUNTAIN_STRATEGIES = ['dispatch', 'greedy', 'lookahead', 'optimal']
const budgetStrategies = ['dispatch', 'greedy', 'lookahead', 'truncated', 'finite']

export function fountainStrategies(maxRefreshes) {
  if (maxRefreshes === 0) return ['dispatch']
  return maxRefreshes === null ? FOUNTAIN_STRATEGIES : budgetStrategies
}

export function isFountainRefreshLimit(value) {
  return Number.isInteger(value) && value >= 0 && value <= FOUNTAIN_MAX_REFRESHES
}

export const FOUNTAIN_REWARDS = ['diamonds', 'rune4', 'rune5', 'gold', 'orbs', 'shards']
export const FOUNTAIN_VALUE_FIELDS = ['rune4', 'gold', 'orbs', 'shards']
export const FOUNTAIN_DEFAULT_VALUES = Object.freeze({ rune4: 20, gold: 0, orbs: 0, shards: 0 })
export const FOUNTAIN_ZERO_VALUES = Object.freeze({ ...FOUNTAIN_DEFAULT_VALUES, rune4: 0 })
export const FOUNTAIN_MAX_VALUE = 1_000_000_000
export const FOUNTAIN_GOLD_UNIT = 1_000_000

const ranks = [
  { rarity: 'SSR', weight: 90, quantities: [60, 1, 183_431_880 / 197, 150, 15], rune: 'rune4' },
  { rarity: 'UR', weight: 8, quantities: [100, 1, 20_349_600 / 17, 500, 25], rune: 'rune5' },
  { rarity: 'LR', weight: 2, quantities: [150, 2, 1_479_000, 800, 40], rune: 'rune5' },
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
  return { ...values, diamonds: 1, rune5: values.rune4 * 2, gold: values.gold / FOUNTAIN_GOLD_UNIT }
}

// Preserve the original expected valuation of a randomly drawn Gold reward.
export function convertFountainHourlyGold(hourlyValue) {
  const oldWeightedHours = 90 * 6 + 8 * 8 + 2 * 10
  const weightedGold = ranks.reduce((total, rank) => total + rank.weight * rank.quantities[2], 0)
  const converted = hourlyValue * oldWeightedHours * FOUNTAIN_GOLD_UNIT / weightedGold
  return Math.min(FOUNTAIN_MAX_VALUE, Number(converted.toFixed(6)))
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

function createTransition(size) {
  return { totals: emptyStats(), choices: new Float64Array(size + 1) }
}

function addBoardStats({ totals, choices }, outcomes, board, probability, count) {
  choices[count] += probability
  if (count > 0) totals[FOUNTAIN_REWARDS.length] += probability
  for (let i = count; i < board.length; i++) {
    const outcome = outcomes[board[i]]
    totals[outcome.rewardIndex] += probability * outcome.quantity
  }
}

function applyTransition({ totals, choices }, rows, unlimited = false) {
  const expected = totals.slice()
  let nonLoopWeight = 0
  for (let size = 0; size < (unlimited ? choices.length - 1 : choices.length); size++) {
    const probability = choices[size]
    nonLoopWeight += probability
    for (let i = 0; i < expected.length; i++) expected[i] += probability * rows[size][i]
  }
  return unlimited ? expected.map((value) => value / nonLoopWeight) : expected
}

function formatStats(row) {
  const rewards = Object.fromEntries(FOUNTAIN_REWARDS.map((reward, i) => [reward, row[i]]))
  const refreshes = row[FOUNTAIN_REWARDS.length]
  const cost = refreshes * FOUNTAIN_REFRESH_COST
  return { ...rewards, refreshes, cost, netDiamonds: rewards.diamonds - cost }
}

export function calculateFountain({ values, doubled = false, maxRefreshes = null }) {
  if (!FOUNTAIN_VALUE_FIELDS.every((field) => isFountainValue(values?.[field]))) {
    throw new RangeError('Invalid Fountain of Prayers valuation')
  }
  if (maxRefreshes !== null && !isFountainRefreshLimit(maxRefreshes)) {
    throw new RangeError('Invalid Fountain of Prayers refresh limit')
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
  const dispatchRows = Array.from({ length: FOUNTAIN_MAX_SLOTS + 1 }, (_, size) =>
    averageRewards.map((value) => value * size),
  )
  if (maxRefreshes === 0) {
    return { singleSlotValue, thresholds: { dispatch: [0] }, strategies: { dispatch: dispatchRows.map(formatStats) } }
  }
  const rows = Object.fromEntries(policyIds.map((id) => [id, [emptyStats()]]))
  const transitions = Object.fromEntries(policyIds.map((id) => [id, [createTransition(0)]]))

  for (let size = 1; size <= FOUNTAIN_MAX_SLOTS; size++) {
    const combinations = boardCount(outcomes.length, size)
    const probabilities = new Float64Array(combinations)
    const partialValues = new Float64Array(combinations)
    let index = 0
    let partialMean = 0
    let oneRefreshMean = 0
    const accumulators = policyIds.map(() => createTransition(size))

    enumerateBoards(outcomes, size, (board, prefix, probability) => {
      const total = prefix[size]
      const greedyChoice = bestRefresh(prefix, greedy)
      oneRefreshMean += probability * (total + greedyChoice.gain)
      addBoardStats(accumulators[0], outcomes, board, probability, greedyChoice.count)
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
        addBoardStats(accumulators[i], outcomes, board, probability, count)
      }
    })

    for (let i = 0; i < policyIds.length; i++) {
      const id = policyIds[i]
      transitions[id].push(accumulators[i])
      if (maxRefreshes === null) rows[id].push(applyTransition(accumulators[i], rows[id], true))
    }
  }
  if (maxRefreshes !== null) {
    return { singleSlotValue, ...calculateBudget(outcomes, values, maxRefreshes, dispatchRows, thresholds, transitions) }
  }
  return {
    singleSlotValue,
    thresholds,
    strategies: formatStrategies({ dispatch: dispatchRows, ...rows }),
  }
}

function formatStrategies(rows) {
  return Object.fromEntries(Object.entries(rows).map(([id, stats]) => [id, stats.map(formatStats)]))
}

function calculateBudget(outcomes, values, maxRefreshes, dispatchRows, unlimitedThresholds, transitions) {
  const fixedPolicies = { greedy: transitions.greedy, lookahead: transitions.lookahead, truncated: transitions.optimal }
  const ids = [...Object.keys(fixedPolicies), 'finite']
  const thresholds = { dispatch: [0], greedy: unlimitedThresholds.greedy, lookahead: unlimitedThresholds.lookahead, truncated: unlimitedThresholds.optimal }
  const budgetThresholds = Object.fromEntries(ids.map((id) => [id, [[0]]]))
  let rows = Object.fromEntries(ids.map((id) => [id, dispatchRows]))

  for (let remaining = 1; remaining <= maxRefreshes; remaining++) {
    for (const id of ids) {
      const continuation = rows[id].map((stats, size) =>
        size === 0 ? 0 : valueFountainTotals(formatStats(stats), values) - FOUNTAIN_REFRESH_COST,
      )
      budgetThresholds[id].push(continuation)
    }

    const finiteThresholds = budgetThresholds.finite[remaining]
    const nextFinite = [emptyStats()]
    for (let size = 1; size <= FOUNTAIN_MAX_SLOTS; size++) {
      const transition = createTransition(size)
      enumerateBoards(outcomes, size, (board, prefix, probability) => {
        const { count } = bestRefresh(prefix, finiteThresholds)
        addBoardStats(transition, outcomes, board, probability, count)
      })
      nextFinite.push(applyTransition(transition, rows.finite))
    }
    rows = Object.fromEntries(Object.entries(fixedPolicies).map(([id, policy]) => [
      id, policy.map((transition) => applyTransition(transition, rows[id])),
    ]))
    // Use the previous budget's rows for every transition, including rerolling every slot.
    rows.finite = nextFinite
  }
  return { thresholds, budgetThresholds, strategies: formatStrategies({ dispatch: dispatchRows, ...rows }) }
}

export function fountainBoardPolicy(result, strategy, remaining = null) {
  if (remaining === 0 || strategy === 'dispatch') return { thresholds: [0] }
  const continuation = result.budgetThresholds?.[strategy]?.[remaining]
  return {
    thresholds: strategy === 'finite' ? continuation : result.thresholds[strategy],
    continuation,
  }
}

export function adviseFountainBoard(board, values, thresholds, continuation = thresholds) {
  const prices = unitValues(values)
  const sorted = board.map((outcome, index) => ({
    ...outcome,
    index,
    value: outcome.quantity * prices[outcome.reward],
  })).sort(compareSlots)
  const prefix = [0]
  for (const slot of sorted) prefix.push(prefix.at(-1) + slot.value)
  const { count, gain } = bestRefresh(prefix, thresholds, Math.min(board.length, thresholds.length - 1))
  return {
    refreshIndexes: sorted.slice(0, count).map((slot) => slot.index),
    gain: count > 0 && continuation !== thresholds ? continuation[count] - prefix[count] : gain,
  }
}
