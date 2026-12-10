<template>
  <div class="view-header">
    <h1 class="view-title">{{ t('fountainTitle') }}</h1>
    <p class="view-desc">{{ t('fountainDescription') }}</p>
  </div>

  <div class="fountain-layout">
    <section class="card fountain-section" :aria-label="t('fountainSettings')">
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
            <option v-for="id in FOUNTAIN_STRATEGIES" :key="id" :value="id">{{ translatePart(id) }}</option>
          </select>
        </label>
        <label class="fountain-check">
          <input v-model="doubled" type="checkbox">
          <span>{{ t('fountainDouble') }}</span>
        </label>
      </div>
    </section>

    <section class="card fountain-section" :aria-label="t('fountainValuation')">
      <h2 class="card-title">{{ t('fountainValuation') }}</h2>
      <p class="fountain-note">{{ t('fountainValuationNote') }}</p>
      <div class="fountain-profiles">
        <fieldset v-for="profile in profiles" :key="profile.id">
          <legend>{{ profileLabel(profile.id) }}</legend>
          <div class="fountain-fields">
            <label v-for="field in FOUNTAIN_VALUE_FIELDS" :key="field">
              <span>{{ rewardLabel(field) }}</span>
              <input
                v-model.number="profile.values[field]"
                class="form-input"
                type="number"
                min="0"
                :max="FOUNTAIN_MAX_VALUE"
                step="any"
                :aria-invalid="!isFountainValue(profile.values[field])"
              >
            </label>
          </div>
          <p class="fountain-note">{{ rewardLabel('rune5') }} · {{ isFountainValue(profile.values.rune4) ? number(profile.values.rune4 * 2) : '—' }}</p>
          <div class="fountain-actions">
            <button class="btn btn-ghost btn-sm" type="button" @click="applyValues(profile.values, FOUNTAIN_DEFAULT_VALUES)">
              {{ t('fountainReset') }}
            </button>
            <button class="btn btn-ghost btn-sm" type="button" @click="applyValues(profile.values, FOUNTAIN_ZERO_VALUES)">
              {{ t('fountainZero') }}
            </button>
          </div>
        </fieldset>
      </div>
    </section>

    <p v-if="status !== 'ready'" class="fountain-note" role="status">
      {{ translatePart(status) }}
      <button v-if="status === 'failed'" class="btn btn-ghost btn-sm" type="button" @click="recalculate">
        {{ t('fountainRetry') }}
      </button>
    </p>

    <template v-if="result">
      <section class="card fountain-section" :aria-label="t('fountainReturns')">
        <h2 class="card-title">{{ t('fountainReturns') }}</h2>
        <p class="fountain-note">{{ t('fountainStrategyNote') }}</p>
        <div class="fountain-metrics">
          <div class="stat-box">
            <div class="stat-label">{{ t('fountainSlotValue') }}</div>
            <div class="stat-value">{{ number(result.a.singleSlotValue) }}</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">{{ t('fountainNetValue') }}</div>
            <div class="stat-value">{{ number(strategyRows[strategy].netValue) }}</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">{{ t('fountainNetDiamonds') }}</div>
            <div class="stat-value">{{ number(strategyRows[strategy].netDiamonds) }}</div>
          </div>
        </div>
        <div class="fountain-scroll" tabindex="0" role="region" :aria-label="t('fountainReturns')">
          <table class="data-table fountain-table">
            <thead><tr>
              <th scope="col">{{ t('fountainMetric') }}</th>
              <th v-for="id in FOUNTAIN_STRATEGIES" :key="id" scope="col" :class="{ 'fountain-selected': id === strategy }">
                <button type="button" class="fountain-column-button" :aria-pressed="id === strategy" @click="strategy = id">
                  {{ translatePart(id) }}
                </button>
              </th>
            </tr></thead>
            <tbody>
              <tr v-for="metric in strategyMetrics" :key="metric">
                <th scope="row">{{ metricLabel(metric) }}</th>
                <td v-for="id in FOUNTAIN_STRATEGIES" :key="id" :class="{ 'fountain-selected': id === strategy }">
                  {{ number(strategyRows[id][metric], metric) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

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
      <p class="fountain-note">{{ t('fountainBoardNote', { strategy: translatePart(strategy) }) }}</p>
      <div class="fountain-fields">
        <label>
          <span>{{ t('fountainBoardSlots') }}</span>
          <select v-model.number="boardSlots" class="form-select">
            <option v-for="size in FOUNTAIN_MAX_SLOTS" :key="size" :value="size">{{ size }}</option>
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
        {{ advice.refreshIndexes.length ? t('fountainBoardGain', { value: number(advice.gain) }) : t('fountainSendAll') }}
      </p>
      <details v-if="result" class="fountain-details">
        <summary>{{ t('fountainThresholds') }}</summary>
        <p class="fountain-note">{{ t('fountainThresholdNote') }}</p>
        <p v-if="strategy === 'dispatch'" class="fountain-note">{{ t('fountainSendAll') }}</p>
        <dl v-else class="fountain-thresholds">
          <div v-for="size in FOUNTAIN_MAX_SLOTS" :key="size">
            <dt>{{ t('fountainSlotCount', { count: size }) }}</dt>
            <dd>{{ number(result.a.thresholds[strategy][size]) }}</dd>
          </div>
        </dl>
      </details>
    </section>

    <section class="card fountain-section" :aria-label="t('fountainProbability')">
      <h2 class="card-title">{{ t('fountainProbability') }}</h2>
      <p class="fountain-note">{{ t('fountainModel') }}</p>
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
              <th scope="row">{{ rewardLabel(outcome.reward) }} {{ rewardQuantity(outcome) }}</th>
              <td>{{ percent.format(outcome.probability) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="fountain-sources">
        <a href="https://wikiwiki.jp/mememori/%E7%A5%88%E3%82%8A%E3%81%AE%E6%B3%89" target="_blank" rel="noopener noreferrer">{{ t('fountainRewardSource') }}</a>
        <a href="https://github.com/moonheart/mementomori-helper/blob/master/MementoMori/Funcs/BountyQuest.cs" target="_blank" rel="noopener noreferrer">{{ t('fountainBaselineSource') }}</a>
      </p>
    </section>
  </div>
</template>

<script setup>
import { computed, onScopeDispose, reactive, ref, shallowRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  adviseFountainBoard, fountainOutcomes, isFountainValue, valueFountainTotals,
  FOUNTAIN_DEFAULT_VALUES, FOUNTAIN_MAX_SLOTS, FOUNTAIN_MAX_VALUE, FOUNTAIN_REFRESH_COST,
  FOUNTAIN_STRATEGIES, FOUNTAIN_VALUE_FIELDS, FOUNTAIN_ZERO_VALUES,
} from '../engine/fountainCalc.js'
import { readStorage, writeStorage } from '../utils/storage.js'

const { t, locale } = useI18n()
const storageKey = 'mmt-calc-fountain-valuations-v1'

function valid(values) {
  return FOUNTAIN_VALUE_FIELDS.every((field) => isFountainValue(values?.[field]))
}

function loadProfiles() {
  let saved
  try {
    saved = JSON.parse(readStorage(storageKey))
  } catch {
    // A corrupt or unavailable preference falls back to the original values.
  }
  return [
    { id: 'a', values: { ...(valid(saved?.a) ? saved.a : FOUNTAIN_DEFAULT_VALUES) } },
    { id: 'b', values: { ...(valid(saved?.b) ? saved.b : FOUNTAIN_ZERO_VALUES) } },
  ]
}

const profiles = reactive(loadProfiles())
const [profileA, profileB] = profiles
const dailySlots = ref(8)
const strategy = ref('optimal')
const doubled = ref(false)
const settlement = ref('a')
const boardSlots = ref(2)
const board = reactive(Array(FOUNTAIN_MAX_SLOTS).fill(''))
const outcomes = computed(() => fountainOutcomes(doubled.value))
const result = shallowRef(null)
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
  if (!profiles.every(({ values }) => valid(values))) {
    status.value = 'invalid'
    return
  }
  status.value = 'loading'
  const id = ++requestId
  const valuesA = { ...profileA.values }
  const valuesB = { ...profileB.values }
  const activity = doubled.value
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
      worker.postMessage({ id, doubled: activity, valuesA, valuesB })
    } catch {
      failed()
    }
  }, 180)
}

watch([profiles, doubled], recalculate, { immediate: true })
onScopeDispose(clearPending)

function applyValues(target, values) {
  Object.assign(target, values)
}

const strategyRows = computed(() => {
  if (!result.value) return null
  const { strategies } = result.value.a
  const baseline = valueFountainTotals(strategies.dispatch[dailySlots.value], profileA.values)
  return Object.fromEntries(FOUNTAIN_STRATEGIES.map((id) => {
    const totals = strategies[id][dailySlots.value]
    const netValue = valueFountainTotals(totals, profileA.values)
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

const advice = computed(() => {
  if (!result.value) return null
  const selected = board.slice(0, boardSlots.value).map((id) => outcomes.value.find((outcome) => outcome.id === id))
  if (selected.some((outcome) => !outcome)) return null
  return adviseFountainBoard(selected, profileA.values, result.value.a.thresholds[strategy.value])
})

const decimal = computed(() => new Intl.NumberFormat(locale.value, { maximumFractionDigits: 2, minimumFractionDigits: 2 }))
const quantity = computed(() => new Intl.NumberFormat(locale.value, { maximumFractionDigits: 3, minimumFractionDigits: 3 }))
const percent = computed(() => new Intl.NumberFormat(locale.value, { style: 'percent', maximumFractionDigits: 1 }))
const rewardMetrics = new Set(['diamonds', 'rune4', 'rune5', 'gold', 'orbs', 'shards'])

function number(value, metric, signed = false) {
  const formatter = rewardMetrics.has(metric) && metric !== 'diamonds' ? quantity.value : decimal.value
  const rounded = Number(value.toFixed(formatter.resolvedOptions().maximumFractionDigits))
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
  if (metric === 'gold') return t('fountainGoldHours')
  return rewardMetrics.has(metric) ? rewardLabel(metric) : translatePart(metric)
}

function rewardQuantity(outcome) {
  return t(outcome.reward === 'gold' ? 'fountainHours' : 'fountainAmount', { count: outcome.quantity })
}
</script>

<style scoped>
.fountain-layout,
.fountain-section {
  display: grid;
  gap: 14px;
  min-width: 0;
}

.fountain-section .card-title,
.fountain-note,
.fountain-sources {
  margin: 0;
}

.fountain-note {
  color: var(--text-muted);
  font-size: var(--fs-sm);
}

.fountain-fields,
.fountain-profiles,
.fountain-metrics {
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr));
}

.fountain-profiles {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 330px), 1fr));
}

.fountain-profiles fieldset {
  display: grid;
  gap: 10px;
  min-width: 0;
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  padding: 12px;
}

.fountain-profiles legend {
  padding-inline: 6px;
}

.fountain-fields label,
.fountain-field {
  display: grid;
  align-content: start;
  gap: 5px;
  min-width: 0;
}

.fountain-fields .fountain-check {
  display: flex;
  align-items: center;
  align-self: end;
  min-height: 36px;
  gap: 8px;
}

.fountain-field {
  justify-self: start;
}

.fountain-actions,
.fountain-sources {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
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
