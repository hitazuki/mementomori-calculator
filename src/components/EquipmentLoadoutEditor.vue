<template>
  <section class="card loadout-editor">
    <div class="loadout-editor-heading">
      <h2>{{ title }}</h2>
      <button v-if="copyable" type="button" class="btn btn-secondary" @click="$emit('copy')">{{ t('loadoutCopy') }}</button>
    </div>
    <details class="loadout-reforge">
      <summary>{{ t('upgradeReforge') }} · {{ summary(loadout.shares) }}</summary>
      <div class="loadout-presets">
        <button class="btn btn-secondary" type="button" @click="loadout.shares = [...EQUAL_REFORGE]">{{ t('loadoutBalanced') }}</button>
        <button class="btn btn-secondary" type="button" @click="loadout.shares = focusShares()">{{ t('loadoutFocused') }}</button>
      </div>
      <div class="loadout-sliders">
        <label v-for="(stat, index) in FOUR_STATS" :key="stat">
          <span>{{ t(`upgrade_${stat}`) }} {{ number(loadout.shares[index]) }}%</span>
          <input type="range" min="0" max="60" step="any" :value="loadout.shares[index]" @input="loadout.shares = adjustReforge(loadout.shares, index, $event.target.valueAsNumber)">
        </label>
      </div>
    </details>
    <div class="loadout-pieces">
      <fieldset v-for="slot in slots" :key="slot">
        <legend>{{ t(`upgradeSlot_${slot}`) }}</legend>
        <div class="loadout-inputs">
          <label>{{ t('upgradeSeries') }}
            <select v-model.number="loadout.pieces[slot].seriesId" class="form-select" @change="updateSeries(slot)">
              <option :value="0">{{ t('loadoutEmpty') }}</option>
              <option v-for="set in gearSeries" :key="set.id" :value="set.id">{{ set.names[locale] ?? set.names.en }}</option>
            </select>
          </label>
          <label>{{ t('equipmentValuesLevel') }}
            <select v-model.number="loadout.pieces[slot].level" class="form-select" :disabled="!loadout.pieces[slot].seriesId"
              @change="updateLevel(loadout.pieces[slot])">
              <option v-for="[tier] in tiers(slot)" :key="tier" :value="tier" :disabled="tier > characterLevel">{{ tier }}</option>
            </select>
          </label>
          <label>{{ t('reinforcementLevel') }}
            <input v-model.number="loadout.pieces[slot].reinforcement" class="form-input" type="number" min="0" step="1"
              :max="loadout.pieces[slot].level" :disabled="!loadout.pieces[slot].seriesId">
          </label>
        </div>
        <label v-if="slot === 'weapon' && hasExclusive(loadout.pieces[slot].seriesId)" class="loadout-check">
          <input v-model="loadout.pieces[slot].exclusive" type="checkbox" @change="updateSeries(slot)">{{ t('loadoutExclusive') }}
        </label>
        <details v-if="loadout.pieces[slot].seriesId" class="loadout-piece-reforge">
          <summary>{{ t('upgradeReforge') }} · {{ loadout.pieces[slot].shares ? summary(loadout.pieces[slot].shares) : t('loadoutInherit') }}</summary>
          <label class="loadout-check">
            <input type="checkbox" :checked="!!loadout.pieces[slot].shares" @change="loadout.pieces[slot].shares = $event.target.checked ? [...loadout.shares] : null">
            {{ t('loadoutOverride') }}
          </label>
          <div v-if="loadout.pieces[slot].shares" class="loadout-sliders">
            <label v-for="(stat, index) in FOUR_STATS" :key="stat">
              <span>{{ t(`upgrade_${stat}`) }} {{ number(loadout.pieces[slot].shares[index]) }}%</span>
              <input type="range" min="0" max="60" step="any" :value="loadout.pieces[slot].shares[index]"
                @input="loadout.pieces[slot].shares = adjustReforge(loadout.pieces[slot].shares, index, $event.target.valueAsNumber)">
            </label>
          </div>
        </details>
      </fieldset>
    </div>
    <div v-if="result?.sets.length" class="loadout-sets">
      <h3>{{ t('loadoutEffects') }}</h3>
      <ul>
        <li v-for="set in result.sets" :key="set.id">
          <strong>{{ set.names[locale] ?? set.names.en }} ×{{ set.count }}</strong>
          <span v-for="effect in set.effects" :key="effect.count" class="loadout-effect">
            {{ effect.count }} · {{ statName(effect.stat) }} +{{ number(effect.value) }}{{ effect.percent ? '%' : '' }}
          </span>
        </li>
      </ul>
    </div>
    <p v-if="!result" role="alert" class="loadout-invalid">{{ t('loadoutInvalid') }}</p>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { adjustReforge, EQUIPMENT_SLOTS, EQUIPMENT_UPGRADE_DATA, EQUAL_REFORGE, FOUR_STATS } from '../engine/equipmentUpgradeCalc.js'
import { loadoutTiers } from '../engine/equipmentLoadoutCalc.js'

const { title, loadout, result, mainStat, characterId, characterLevel, copyable } = defineProps({
  title: String, loadout: Object, result: Object, mainStat: String, characterId: Number, characterLevel: [Number, String], copyable: Boolean,
})
defineEmits(['copy'])
const { t, locale } = useI18n()
const slots = Object.keys(EQUIPMENT_SLOTS)
const gearSeries = EQUIPMENT_UPGRADE_DATA.series
const format = computed(() => new Intl.NumberFormat(locale.value, { maximumFractionDigits: 1 }))
const number = value => format.value.format(value)
const summary = shares => shares.map(number).join(' / ') + '%'
const statName = stat => t(stat === 'pen' ? 'loadoutDefensePen' : `upgrade_${stat}`)
const focusShares = () => FOUR_STATS.map(key => key === mainStat ? 55 : 15)
const hasExclusive = id => loadoutTiers('weapon', id, true, EQUIPMENT_UPGRADE_DATA, characterId).length > 0
const tiers = slot => {
  const { seriesId, exclusive } = loadout.pieces[slot]
  return loadoutTiers(slot, seriesId, exclusive, EQUIPMENT_UPGRADE_DATA, characterId)
}

function updateSeries(slot) {
  const piece = loadout.pieces[slot]
  if (!hasExclusive(piece.seriesId)) piece.exclusive = false
  const rows = tiers(slot)
  if (rows.length && !rows.some(row => row[0] === piece.level)) {
    piece.level = rows.filter(row => row[0] <= Math.min(piece.level, characterLevel)).at(-1)?.[0] ?? rows[0][0]
    updateLevel(piece)
  }
}

function updateLevel(piece) {
  piece.reinforcement = piece.reinforcement > piece.level ? piece.level : piece.reinforcement
}
</script>

<style scoped>
.loadout-editor { min-width: 0; padding: 16px; }
.loadout-editor-heading, .loadout-presets { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
.loadout-editor-heading h2 { font-size: 1.1rem; }
.loadout-reforge { margin: 10px 0; }
.loadout-reforge summary, .loadout-piece-reforge summary { cursor: pointer; color: var(--gold); font-size: .85rem; }
.loadout-presets { justify-content: flex-start; margin: 8px 0; }
.loadout-pieces { display: grid; gap: 8px; }
.loadout-pieces fieldset { border: 1px solid var(--border-subtle); border-radius: 8px; padding: 8px; min-width: 0; }
.loadout-pieces legend { padding: 0 5px; font-size: .85rem; font-weight: 600; }
.loadout-inputs { display: grid; grid-template-columns: minmax(0, 1.5fr) repeat(2, minmax(0, 1fr)); gap: 8px; }
.loadout-inputs label, .loadout-sliders label { display: grid; gap: 4px; font-size: .8rem; min-width: 0; }
.loadout-inputs :is(select, input), .loadout-sliders input { width: 100%; min-width: 0; }
.loadout-inputs :is(select, input) { padding-inline: 6px; }
.loadout-sliders { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 12px; margin-top: 6px; }
.loadout-sliders input { accent-color: var(--gold); }
.loadout-check { display: flex; gap: 6px; align-items: center; font-size: .8rem; margin-top: 6px; }
.loadout-piece-reforge { margin-top: 6px; }
.loadout-sets { margin-top: 12px; }
.loadout-sets h3 { font-size: .9rem; }
.loadout-sets ul { padding: 0; list-style: none; }
.loadout-sets li { display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap; margin-top: 6px; font-size: .8rem; }
.loadout-effect { background: var(--bg-input); border-radius: 4px; padding: 2px 6px; }
.loadout-invalid { color: var(--danger, #d45c5c); margin-top: 8px; }
@media (max-width: 700px) { .loadout-editor { padding: 12px; } }
</style>
