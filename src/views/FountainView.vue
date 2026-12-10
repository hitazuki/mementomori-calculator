<template>
  <div class="view-header">
    <h1 class="view-title">{{ t('fountainTitle') }}</h1>
    <p class="view-desc">{{ t('fountainDescription') }}</p>
  </div>

  <div class="fountain-layout">
    <div class="fountain-overview">
      <section class="card fountain-section fountain-controls" :aria-label="t('fountainSettings')">
        <h2 class="card-title">{{ t('fountainSettings') }}</h2>
        <div class="fountain-fields">
          <label>
            <span>{{ t('fountainDailySlots') }}</span>
            <select v-model.number="dailySlots" class="form-select">
              <option v-for="size in [6, 7, 8, 9, 10]" :key="size" :value="size">{{ size }}</option>
            </select>
          </label>
          <label>
            <span>{{ t('fountainStrategy') }}</span>
            <select v-model="strategy" class="form-select">
              <option v-for="id in availableStrategies" :key="id" :value="id">{{ translatePart(id) }}</option>
            </select>
          </label>
          <label>
            <span>{{ t('fountainRefreshLimit') }}</span>
            <input
              v-model.number="refreshLimit"
              class="form-input"
              type="number"
              min="0"
              :max="FOUNTAIN_MAX_REFRESHES"
              step="1"
              :placeholder="t('fountainUnlimited')"
              :aria-invalid="!validLimit"
              aria-describedby="fountain-limit-help"
            >
          </label>
          <label class="fountain-check">
            <input v-model="doubled" type="checkbox">
            <span>{{ t('fountainDouble') }}</span>
          </label>
        </div>
        <p id="fountain-limit-help" class="fountain-note">{{ t('fountainRefreshLimitHint') }}</p>

        <div class="fountain-valuation-heading">
          <h2 class="card-title">{{ t('fountainValuation') }}</h2>
          <div class="fountain-switch" role="group" :aria-label="t('fountainValuation')">
            <button
              v-for="profile in profiles"
              :key="profile.id"
              type="button"
              :aria-label="profileLabel(profile.id)"
              :aria-pressed="activeId === profile.id"
              @click="activeId = profile.id"
            >{{ profile.id.toUpperCase() }}</button>
          </div>
        </div>
        <fieldset class="fountain-editor" :aria-label="profileLabel(activeId)">
          <div class="fountain-fields">
            <label v-for="field in FOUNTAIN_VALUE_FIELDS" :key="field">
              <span class="fountain-item">
                <img :src="rewardIcon(field)" alt="" width="22" height="22">
                {{ metricLabel(field) }}
              </span>
              <input
                v-model.number="activeValues[field]"
                class="form-input"
                type="number"
                min="0"
                :max="FOUNTAIN_MAX_VALUE"
                step="any"
                :aria-invalid="!isFountainValue(activeValues[field])"
              >
            </label>
          </div>
          <p class="fountain-note fountain-item">
            <img :src="rewardIcon('rune5')" alt="" width="22" height="22">
            {{ rewardLabel('rune5') }} · {{ isFountainValue(activeValues.rune4) ? number(activeValues.rune4 * 2) : '—' }}
          </p>
          <p class="fountain-note">{{ t('fountainValuationNote') }}</p>
          <div class="fountain-actions">
            <button class="btn btn-ghost btn-sm" type="button" @click="applyValues(activeValues, FOUNTAIN_DEFAULT_VALUES)">
              {{ t('fountainReset') }}
            </button>
            <button class="btn btn-ghost btn-sm" type="button" @click="applyValues(activeValues, FOUNTAIN_ZERO_VALUES)">
              {{ t('fountainZero') }}
            </button>
          </div>
        </fieldset>
      </section>

      <div class="fountain-results">
        <section class="card fountain-section fountain-summary" :aria-label="t('fountainRewardChart')">
          <div class="fountain-overview-heading">
            <h2 class="card-title">{{ t('fountainRewardChart') }}</h2>
            <span class="fountain-profile-tag">{{ profileLabel(activeId) }} · {{ translatePart(strategy) }}</span>
          </div>
          <p v-if="status !== 'ready'" class="fountain-note" role="status">
            {{ status === 'invalidLimit' ? t('fountainInvalidLimit', { max: FOUNTAIN_MAX_REFRESHES }) : translatePart(status) }}
            <button v-if="status === 'failed'" class="btn btn-ghost btn-sm" type="button" @click="recalculate">
              {{ t('fountainRetry') }}
            </button>
          </p>
          <template v-if="activeResult">
            <dl class="fountain-metrics">
              <div>
                <dt>{{ t('fountainNetValue') }}</dt>
                <dd>{{ number(strategyRows[strategy].netValue) }}</dd>
              </div>
              <div>
                <dt>{{ t('fountainNetDiamonds') }}</dt>
                <dd>{{ number(strategyRows[strategy].netDiamonds) }}</dd>
              </div>
              <div>
                <dt>{{ t('fountainSlotValue') }}</dt>
                <dd>{{ number(activeResult.singleSlotValue) }}</dd>
              </div>
            </dl>
            <ul class="fountain-reward-chart">
              <li v-for="reward in FOUNTAIN_REWARDS" :key="reward" class="fountain-reward">
                <div class="fountain-item fountain-reward-label">
                  <img :src="rewardIcon(reward)" alt="" width="28" height="28">
                  <span>{{ metricLabel(reward) }}</span>
                </div>
                <div
                  v-for="profile in profiles"
                  :key="profile.id"
                  class="fountain-bar-row"
                  :class="['fountain-bars-' + profile.id, { 'fountain-active-bar': activeId === profile.id }]"
                >
                  <span>{{ profile.id.toUpperCase() }}</span>
                  <span class="fountain-bar-track" aria-hidden="true">
                    <span :style="{ width: barWidth(reward, profile.id) }"></span>
                  </span>
                  <strong>{{ number(comparison[profile.id][reward], reward) }}</strong>
                </div>
              </li>
            </ul>
            <p class="fountain-note">{{ t('fountainChartNote') }}</p>
          </template>
        </section>

        <section v-if="result" class="card fountain-section fountain-returns" :aria-label="t('fountainReturns')">
          <h2 class="card-title">{{ t('fountainReturns') }}</h2>
          <p class="fountain-note">{{ t('fountainStrategyNote', { profile: profileLabel(activeId) }) }}</p>
          <template v-if="maxRefreshes > 0">
            <p class="fountain-note">{{ t('fountainBudgetNote', { count: maxRefreshes }) }}</p>
            <p class="fountain-budget-delta">
              {{ t('fountainBudgetDifference', { value: quantity.format(budgetDifference) }) }}
            </p>
          </template>
          <div class="fountain-scroll" tabindex="0" role="region" :aria-label="t('fountainReturns')">
            <table class="data-table fountain-table">
              <thead><tr>
                <th scope="col">{{ t('fountainMetric') }}</th>
                <th v-for="id in availableStrategies" :key="id" scope="col" :class="{ 'fountain-selected': id === strategy }">
                  <button type="button" class="fountain-column-button" :aria-pressed="id === strategy" @click="strategy = id">
                    {{ translatePart(id) }}
                  </button>
                </th>
              </tr></thead>
              <tbody>
                <tr v-for="metric in strategyMetrics" :key="metric">
                  <th scope="row">{{ metricLabel(metric) }}</th>
                  <td v-for="id in availableStrategies" :key="id" :class="{ 'fountain-selected': id === strategy }">
                    {{ number(strategyRows[id][metric], metric) }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>

    <template v-if="result">
      <section class="card fountain-section" :aria-label="t('fountainComparison')">
        <h2 class="card-title">{{ t('fountainComparison') }}</h2>
        <p class="fountain-note">{{ t('fountainCompareNote', { strategy: translatePart(strategy) }) }}</p>
        <label class="fountain-field">
          <span>{{ t('fountainSettlement') }}</span>
          <select v-model="settlement" class="form-select">
            <option v-for="profile in profiles" :key="profile.id" :value="profile.id">{{ profileLabel(profile.id) }}</option>
          </select>
        </label>
        <div class="fountain-scroll" tabindex="0" role="region" :aria-label="t('fountainComparison')">
          <table class="data-table fountain-table">
            <thead><tr>
              <th scope="col">{{ t('fountainMetric') }}</th>
              <th scope="col">{{ profileLabel('a') }}</th>
              <th scope="col">{{ profileLabel('b') }}</th>
              <th scope="col">{{ t('fountainProfileDelta') }}</th>
            </tr></thead>
            <tbody>
              <tr v-for="metric in metrics" :key="metric">
                <th scope="row">{{ metricLabel(metric) }}</th>
                <td>{{ number(comparison.a[metric], metric) }}</td>
                <td>{{ number(comparison.b[metric], metric) }}</td>
                <td>{{ number(comparison.b[metric] - comparison.a[metric], metric, true) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <section class="card fountain-section" :aria-label="t('fountainBoard')">
      <h2 class="card-title">{{ t('fountainBoard') }}</h2>
      <p class="fountain-note">{{ t('fountainBoardNote', { profile: profileLabel(activeId), strategy: translatePart(strategy) }) }}</p>
      <div class="fountain-fields">
        <label>
          <span>{{ t('fountainBoardSlots') }}</span>
          <select v-model.number="boardSlots" class="form-select">
            <option v-for="size in FOUNTAIN_MAX_SLOTS" :key="size" :value="size">{{ size }}</option>
          </select>
        </label>
        <label v-if="validLimit && maxRefreshes !== null">
          <span>{{ t('fountainRefreshesRemaining') }}</span>
          <select v-model.number="remainingRefreshes" class="form-select">
            <option v-for="size in maxRefreshes + 1" :key="size" :value="size - 1">{{ size - 1 }}</option>
          </select>
        </label>
        <label v-for="slot in boardSlots" :key="slot">
          <span>
            {{ t('fountainSlot', { slot }) }}
            <strong v-if="advice" :class="advice.refreshIndexes.includes(slot - 1) ? 'fountain-action' : ''">
              · {{ t(advice.refreshIndexes.includes(slot - 1) ? 'fountainRefresh' : 'fountainSend') }}
            </strong>
          </span>
          <select v-model="board[slot - 1]" class="form-select">
            <option value="">{{ t('fountainChooseReward') }}</option>
            <option v-for="outcome in outcomes" :key="outcome.id" :value="outcome.id">
              {{ outcome.rarity }} · {{ rewardLabel(outcome.reward) }} {{ rewardQuantity(outcome) }}
            </option>
          </select>
        </label>
      </div>
      <p v-if="advice" class="fountain-note" aria-live="polite">
        {{
          advice.refreshIndexes.length
            ? t(advice.gain >= 0 ? 'fountainBoardGain' : 'fountainBoardLoss', { value: number(Math.abs(advice.gain)) })
            : t('fountainSendAll')
        }}
      </p>
      <details v-if="result" class="fountain-details">
        <summary>{{ t('fountainThresholds') }}</summary>
        <p class="fountain-note">{{ t('fountainThresholdNote') }}</p>
        <p v-if="boardPolicy.thresholds.length === 1" class="fountain-note">{{ t('fountainSendAll') }}</p>
        <dl v-else class="fountain-thresholds">
          <div v-for="size in FOUNTAIN_MAX_SLOTS" :key="size">
            <dt>{{ t('fountainSlotCount', { count: size }) }}</dt>
            <dd>{{ number(boardPolicy.thresholds[size]) }}</dd>
          </div>
        </dl>
      </details>
    </section>

    <details class="card fountain-section fountain-probability">
      <summary class="card-title">{{ t('fountainProbability') }}</summary>
      <div class="fountain-probability-body">
        <p class="fountain-note">{{ t('fountainModel') }}</p>
        <p class="fountain-note">{{ t('fountainGoldSample') }}</p>
        <p class="fountain-note">{{ t('fountainAssumptions', { cost: FOUNTAIN_REFRESH_COST }) }}</p>
        <div class="fountain-scroll" tabindex="0" role="region" :aria-label="t('fountainProbability')">
          <table class="data-table fountain-table">
            <thead><tr>
              <th scope="col">{{ t('fountainRarity') }}</th>
              <th scope="col">{{ t('fountainReward') }}</th>
              <th scope="col">{{ t('fountainProbability') }}</th>
            </tr></thead>
            <tbody>
              <tr v-for="outcome in outcomes" :key="outcome.id">
                <td>{{ outcome.rarity }}</td>
                <th scope="row">
                <span class="fountain-item">
                  <img :src="rewardIcon(outcome.reward)" alt="" width="22" height="22" loading="lazy">
                  {{ rewardLabel(outcome.reward) }} {{ rewardQuantity(outcome) }}
                </span>
              </th>
                <td>{{ percent.format(outcome.probability) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p class="fountain-sources">
          <a href="https://wikiwiki.jp/mememori/%E7%A5%88%E3%82%8A%E3%81%AE%E6%B3%89" target="_blank" rel="noopener noreferrer">{{ t('fountainRewardSource') }}</a>
          <a href="https://github.com/moonheart/mementomori-helper/blob/master/MementoMori/Funcs/BountyQuest.cs" target="_blank" rel="noopener noreferrer">{{ t('fountainBaselineSource') }}</a>
        </p>
      </div>
    </details>
  </div>
</template>

<script setup>
import { computed, onScopeDispose, reactive, ref, shallowRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  adviseFountainBoard, convertFountainHourlyGold, fountainBoardPolicy, fountainOutcomes, fountainStrategies,
  isFountainRefreshLimit, isFountainValue, valueFountainTotals,
  FOUNTAIN_DEFAULT_VALUES, FOUNTAIN_GOLD_UNIT, FOUNTAIN_MAX_REFRESHES, FOUNTAIN_MAX_SLOTS, FOUNTAIN_MAX_VALUE,
  FOUNTAIN_REFRESH_COST, FOUNTAIN_REWARDS, FOUNTAIN_VALUE_FIELDS, FOUNTAIN_ZERO_VALUES,
} from '../engine/fountainCalc.js'
import { readStorage, writeStorage } from '../utils/storage.js'

const { t, locale } = useI18n()
const storageKey = 'mmt-calc-fountain-valuations-v2'

function valid(values) {
  return FOUNTAIN_VALUE_FIELDS.every((field) => isFountainValue(values?.[field]))
}

function loadProfiles() {
  const stored = readStorage(storageKey)
  let saved
  try {
    saved = JSON.parse(stored ?? readStorage('mmt-calc-fountain-valuations-v1'))
  } catch {
    // A corrupt or unavailable preference falls back to the original values.
  }
  return ['a', 'b'].map((id) => {
    const savedValues = saved?.[id]
    const fallback = id === 'a' ? FOUNTAIN_DEFAULT_VALUES : FOUNTAIN_ZERO_VALUES
    const values = { ...(valid(savedValues) ? savedValues : fallback) }
    if (stored === null) values.gold = convertFountainHourlyGold(values.gold)
    return { id, values }
  })
}

const profiles = reactive(loadProfiles())
const [profileA, profileB] = profiles
const activeId = ref('a')
const activeValues = computed(() => activeId.value === 'a' ? profileA.values : profileB.values)
const dailySlots = ref(8)
const refreshLimit = ref('')
const maxRefreshes = computed(() => refreshLimit.value === '' ? null : refreshLimit.value)
const validLimit = computed(() => maxRefreshes.value === null || isFountainRefreshLimit(maxRefreshes.value))
const availableStrategies = computed(() => fountainStrategies(validLimit.value ? maxRefreshes.value : null))
const selectedStrategy = ref('optimal')
const strategy = computed({
  get: () => availableStrategies.value.includes(selectedStrategy.value)
    ? selectedStrategy.value
    : availableStrategies.value.at(-1),
  set: (value) => { selectedStrategy.value = value },
})
const remainingRefreshes = ref(null)
const doubled = ref(false)
const settlement = ref('a')
const boardSlots = ref(2)
const board = reactive(Array(FOUNTAIN_MAX_SLOTS).fill(''))
const outcomes = computed(() => fountainOutcomes(doubled.value))
const result = shallowRef(null)
const activeResult = computed(() => result.value?.[activeId.value])
const boardPolicy = computed(() => activeResult.value
  ? fountainBoardPolicy(activeResult.value, strategy.value, remainingRefreshes.value)
  : null)
const status = ref('loading')
const metrics = ['netValue', 'netDiamonds', 'refreshes', 'cost', 'diamonds', 'rune4', 'rune5', 'gold', 'orbs', 'shards']
const strategyMetrics = ['netValue', 'dispatchDelta', ...metrics.slice(1)]
let worker
let timer
let requestId = 0

function clearPending() {
  clearTimeout(timer)
  worker?.terminate()
  worker = undefined
}

function recalculate() {
  clearPending()
  result.value = null
  if (!validLimit.value) {
    status.value = 'invalidLimit'
    return
  }
  if (!profiles.every(({ values }) => valid(values))) {
    status.value = 'invalid'
    return
  }
  status.value = 'loading'
  const id = ++requestId
  const valuesA = { ...profileA.values }
  const valuesB = { ...profileB.values }
  const activity = doubled.value
  const limit = maxRefreshes.value
  writeStorage(storageKey, JSON.stringify({ a: valuesA, b: valuesB }))
  timer = setTimeout(() => {
    function failed() {
      if (id !== requestId) return
      clearPending()
      status.value = 'failed'
    }

    try {
      worker = new Worker(new URL('../composables/fountain.worker.js', import.meta.url), { type: 'module' })
      worker.onmessage = ({ data }) => {
        if (data.id !== requestId) return
        if (data.failed) {
          failed()
          return
        }
        result.value = data
        status.value = 'ready'
        clearPending()
      }
      worker.onerror = failed
      worker.onmessageerror = failed
      worker.postMessage({ id, doubled: activity, valuesA, valuesB, maxRefreshes: limit })
    } catch {
      failed()
    }
  }, 180)
}

watch(maxRefreshes, (limit) => {
  if (validLimit.value) remainingRefreshes.value = limit
})
watch([profiles, doubled, maxRefreshes], recalculate, { immediate: true })
onScopeDispose(clearPending)

function applyValues(target, values) {
  Object.assign(target, values)
}

const strategyRows = computed(() => {
  if (!activeResult.value) return null
  const { strategies } = activeResult.value
  const baseline = valueFountainTotals(strategies.dispatch[dailySlots.value], activeValues.value)
  return Object.fromEntries(availableStrategies.value.map((id) => {
    const totals = strategies[id][dailySlots.value]
    const netValue = valueFountainTotals(totals, activeValues.value)
    return [id, { ...totals, netValue, dispatchDelta: netValue - baseline }]
  }))
})

const comparison = computed(() => {
  if (!result.value) return null
  const prices = settlement.value === 'b' ? profileB.values : profileA.values
  return Object.fromEntries(profiles.map(({ id }) => {
    const totals = result.value[id].strategies[strategy.value][dailySlots.value]
    return [id, { ...totals, netValue: valueFountainTotals(totals, prices) }]
  }))
})

const budgetDifference = computed(() => Math.max(0, strategyRows.value.finite.netValue - strategyRows.value.truncated.netValue))

const advice = computed(() => {
  if (!boardPolicy.value) return null
  const selected = board.slice(0, boardSlots.value).map((id) => outcomes.value.find((outcome) => outcome.id === id))
  if (selected.some((outcome) => !outcome)) return null
  const { thresholds, continuation } = boardPolicy.value
  return adviseFountainBoard(selected, activeValues.value, thresholds, continuation)
})

const decimal = computed(() => new Intl.NumberFormat(locale.value, { maximumFractionDigits: 2, minimumFractionDigits: 2 }))
const quantity = computed(() => new Intl.NumberFormat(locale.value, { maximumFractionDigits: 3, minimumFractionDigits: 3 }))
const percent = computed(() => new Intl.NumberFormat(locale.value, { style: 'percent', maximumFractionDigits: 1 }))
const rewardIcons = { diamonds: '0009', rune4: '0058', rune5: '0058', gold: '0010', orbs: '0016', shards: '0070' }

function rewardIcon(reward) {
  return `${import.meta.env.BASE_URL}images/items/Item_${rewardIcons[reward]}.png`
}

function barWidth(reward, id) {
  const { a, b } = comparison.value
  const maximum = Math.max(a[reward], b[reward])
  return maximum > 0 ? `${comparison.value[id][reward] / maximum * 100}%` : '0%'
}

function number(value, metric, signed = false) {
  const formatter = FOUNTAIN_REWARDS.includes(metric) && metric !== 'diamonds' ? quantity.value : decimal.value
  const displayValue = metric === 'gold' ? value / FOUNTAIN_GOLD_UNIT : value
  const rounded = Number(displayValue.toFixed(formatter.resolvedOptions().maximumFractionDigits))
  return (signed && rounded > 0 ? '+' : '') + formatter.format(rounded === 0 ? 0 : rounded)
}

function profileLabel(id) {
  return t('fountainProfile', { id: id.toUpperCase() })
}

function translatePart(part) {
  return t('fountain' + part[0].toUpperCase() + part.slice(1))
}

function rewardLabel(reward) {
  return translatePart('reward' + reward[0].toUpperCase() + reward.slice(1))
}

function metricLabel(metric) {
  if (metric === 'gold') return t('fountainGoldMillions')
  return FOUNTAIN_REWARDS.includes(metric) ? rewardLabel(metric) : translatePart(metric)
}

function rewardQuantity(outcome) {
  if (outcome.reward === 'gold') {
    return t('fountainGoldAmount', { count: number(outcome.quantity, 'gold') })
  }
  return t('fountainAmount', { count: outcome.quantity })
}
</script>

<style scoped>
.fountain-layout,
.fountain-section,
.fountain-results,
.fountain-probability-body {
  display: grid;
  gap: 12px;
  min-width: 0;
}

.fountain-section {
  align-content: start;
  padding: 16px;
}

.fountain-overview {
  display: grid;
  align-items: start;
  grid-template-columns: minmax(300px, 2fr) minmax(0, 5fr);
  gap: 12px;
}

.fountain-section .card-title,
.fountain-note,
.fountain-sources {
  margin: 0;
}

.fountain-note {
  color: var(--text-muted);
  font-size: var(--fs-xs);
}

.fountain-budget-delta {
  margin: 0;
  color: var(--gold);
  font-size: var(--fs-sm);
}

.fountain-fields {
  display: grid;
  gap: 8px 10px;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr));
}

.fountain-controls .fountain-fields {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.fountain-fields label,
.fountain-field {
  display: grid;
  align-content: start;
  gap: 4px;
  min-width: 0;
  font-size: var(--fs-sm);
}

.fountain-fields :is(.form-input, .form-select) {
  width: 100%;
  min-width: 0;
}

.fountain-fields .fountain-check {
  display: flex;
  align-items: center;
  align-self: end;
  gap: 8px;
  min-height: var(--control-h);
}

.fountain-field {
  justify-self: start;
}

.fountain-valuation-heading,
.fountain-overview-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.fountain-valuation-heading {
  border-top: 1px solid var(--border-subtle);
  padding-top: 10px;
}

.fountain-switch {
  display: inline-flex;
  padding: 2px;
  gap: 2px;
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  background: var(--bg-base);
}

.fountain-switch button {
  min-width: 34px;
  min-height: 30px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--text-secondary);
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}

.fountain-switch button[aria-pressed='true'] {
  color: var(--gold-light);
  background: var(--gold-dim);
}

.fountain-editor {
  border: 0;
  display: grid;
  gap: 8px;
  min-width: 0;
  margin: 0;
  padding: 0;
}

.fountain-actions,
.fountain-sources {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.fountain-item {
  display: flex;
  gap: 6px;
  align-items: center;
  min-width: 0;
}

.fountain-item img {
  flex: none;
  object-fit: contain;
}

.fountain-profile-tag {
  color: var(--gold);
  font-size: var(--fs-xs);
}

.fountain-metrics,
.fountain-reward-chart {
  margin: 0;
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.fountain-metrics > div,
.fountain-reward {
  min-width: 0;
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  background: color-mix(in srgb, var(--bg-base) 65%, transparent);
  padding: 9px 10px;
}

.fountain-metrics dt {
  color: var(--text-secondary);
  font-size: var(--fs-xs);
}

.fountain-metrics dd {
  margin: 3px 0 0;
  color: var(--gold);
  font-size: clamp(16px, 2vw, 24px);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}

.fountain-reward-chart {
  list-style: none;
  padding: 0;
}

.fountain-reward-label {
  font-size: var(--fs-xs);
  font-weight: 600;
  margin-bottom: 4px;
  overflow-wrap: anywhere;
}

.fountain-bar-row {
  display: grid;
  grid-template-columns: 1ch minmax(0, 1fr) auto;
  gap: 6px;
  align-items: center;
  min-height: 19px;
  color: var(--text-secondary);
  font-size: var(--fs-xs);
  font-variant-numeric: tabular-nums;
}

.fountain-bars-a {
  --fountain-bar: var(--gold);
}

.fountain-bars-b {
  --fountain-bar: var(--info);
}

.fountain-active-bar {
  color: var(--text-primary);
}

.fountain-active-bar > :first-child {
  color: var(--fountain-bar);
  font-weight: 700;
}

.fountain-bar-track {
  display: block;
  height: 5px;
  border-radius: 4px;
  overflow: hidden;
  background-color: var(--border-subtle);
}

.fountain-bar-track > span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background-color: var(--fountain-bar);
}

.fountain-probability > summary {
  cursor: pointer;
  list-style: revert;
}

.fountain-probability[open] > summary {
  margin-bottom: 12px;
}

@media (max-width: 1024px) {
  .fountain-overview {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 540px) {
  .fountain-section {
    padding: 12px;
  }

  .fountain-reward-chart {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .fountain-metrics > div,
  .fountain-reward {
    padding-inline: 7px;
  }
}

.fountain-scroll {
  max-width: 100%;
  overflow-x: auto;
}

.fountain-table {
  width: 100%;
  font-variant-numeric: tabular-nums;
}

.fountain-table :is(th, td) {
  white-space: nowrap;
  padding: 8px 10px;
}

.fountain-returns .fountain-table thead th {
  min-width: 60px;
  white-space: normal;
}

.fountain-table tbody th {
  font-weight: 500;
  text-align: start;
}

.fountain-table td {
  text-align: end;
}

.fountain-selected {
  background: color-mix(in srgb, var(--gold) 12%, transparent);
}

.fountain-column-button {
  background: transparent;
  border: 0;
  color: inherit;
  cursor: pointer;
  font: inherit;
}

.fountain-column-button[aria-pressed='true'],
.fountain-action {
  color: var(--gold);
}

.fountain-details > summary {
  cursor: pointer;
  margin-bottom: 6px;
}

.fountain-thresholds {
  display: grid;
  gap: 6px;
  grid-template-columns: repeat(auto-fit, minmax(96px, 1fr));
  margin-bottom: 0;
}

.fountain-thresholds div {
  padding: 6px 8px;
  border: 1px solid var(--border-subtle);
  border-radius: 6px;
}

.fountain-thresholds dd {
  margin: 0;
  font-variant-numeric: tabular-nums;
}
</style>
