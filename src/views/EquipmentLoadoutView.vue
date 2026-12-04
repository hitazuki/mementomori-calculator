<template>
  <section class="loadout-view">
    <header class="view-header">
      <h1 class="view-title">{{ t('equipmentLoadoutTitle') }}</h1>
      <p class="view-desc">{{ t('equipmentLoadoutDescription') }}</p>
    </header>

    <details class="card loadout-conditions">
      <summary>
        <strong>{{ t('equipmentCommonConditions') }}</strong>
        <span>{{ selectionLabel }} · Lv{{ panel.level }} · {{ t('upgradeEnemyLevel') }} {{ combat.enemyLevel }}</span>
      </summary>
      <EquipmentConditionsFields loadout />
    </details>

    <div class="loadout-results" aria-live="polite">
      <div v-for="stat in primaryStats" :key="stat" class="card loadout-result" :data-stat="stat">
        <strong>{{ statName(stat) }}</strong>
        <span class="loadout-values">{{ resultValue(resultA, stat) }} → {{ resultValue(resultB, stat) }}</span>
        <output :class="changeClass(stat)">{{ relativeChange(stat) }}</output>
      </div>
    </div>

    <div class="loadout-editor-grid">
      <EquipmentLoadoutEditor :title="t('loadoutA')" :loadout="loadoutA" :result="resultA" :main-stat="loadoutBaseline.mainStat ?? 'dex'" :character-id="characterId" :character-level="panel.level" />
      <EquipmentLoadoutEditor :title="t('loadoutB')" :loadout="loadoutB" :result="resultB" :main-stat="loadoutBaseline.mainStat ?? 'dex'" :character-id="characterId" :character-level="panel.level" copyable @copy="copyA" />
    </div>

    <details v-if="resultA && resultB" class="card loadout-breakdown">
      <summary>{{ t('loadoutDetails') }}</summary>
      <div class="loadout-table">
        <table>
          <thead><tr><th>{{ t('upgradeStat') }}</th><th>{{ t('loadoutA') }}</th><th>{{ t('loadoutB') }}</th><th>{{ t('upgradeIncrement') }}</th></tr></thead>
          <tbody>
            <tr v-for="stat in detailStats" :key="stat">
              <th scope="row">{{ statName(stat) }}</th>
              <td>{{ resultValue(resultA, stat) }}</td><td>{{ resultValue(resultB, stat) }}</td>
              <td :class="changeClass(stat)">{{ signed(resultB.panel[stat] - resultA.panel[stat]) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </details>
    <p class="view-desc">{{ t('loadoutScope') }}</p>
  </section>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import EquipmentConditionsFields from '../components/EquipmentConditionsFields.vue'
import EquipmentLoadoutEditor from '../components/EquipmentLoadoutEditor.vue'
import { useEquipmentConditions } from '../composables/useEquipmentConditions.js'
import { useEquipmentCharacterCatalog } from '../composables/useEquipmentCharacterCatalog.js'
import { buildEquipmentLoadout } from '../engine/equipmentLoadoutCalc.js'
import { equipmentCharacterWeaponTiers } from '../engine/equipmentCharacterStats.js'

const { t, locale } = useI18n()
const { panel, panelMode, characterId, combat, loadoutBaseline } = useEquipmentConditions()
const { selectionLabel } = useEquipmentCharacterCatalog()
const piece = (seriesId, level = 240, exclusive = false) => ({ seriesId, level, reinforcement: level, exclusive, shares: null })
const loadoutA = ref({
  shares: [15, 15, 55, 15],
  pieces: { weapon: piece(14, 500, true), accessory: piece(13), hands: piece(10, 500), head: piece(14), body: piece(13), feet: piece(10, 500) },
})
const loadoutB = ref({
  shares: [...loadoutA.value.shares],
  pieces: { weapon: piece(14, 500, true), accessory: piece(14), hands: piece(14), head: piece(14), body: piece(14), feet: piece(14) },
})
watch(characterId, id => {
  for (const loadout of [loadoutA.value, loadoutB.value]) {
    const weapon = loadout.pieces.weapon
    if (weapon.exclusive && !equipmentCharacterWeaponTiers(id, weapon.seriesId).some(tier => tier[0] === weapon.level)) weapon.exclusive = false
  }
})
const resultA = computed(() => buildEquipmentLoadout(loadoutBaseline.value, combat.value, loadoutA.value.pieces, loadoutA.value.shares))
const resultB = computed(() => buildEquipmentLoadout(loadoutBaseline.value, combat.value, loadoutB.value.pieces, loadoutB.value.shares))
const primaryStats = ['atk', 'hp', 'physEhp', 'magEhp']
const detailStats = computed(() => [
  'def', 'pdef', 'mdef', ...(panelMode.value === 'preset' ? ['str', 'mag', 'dex'] : []), 'sta', 'crit', 'critRes', 'debuffRes', 'pen',
])
const number = computed(() => new Intl.NumberFormat(locale.value, { maximumFractionDigits: 2 }))
const changes = computed(() => new Intl.NumberFormat(locale.value, { maximumFractionDigits: 2, signDisplay: 'exceptZero' }))
const signed = value => changes.value.format(value)
const statName = stat => t(['pen', 'physEhp', 'magEhp'].includes(stat) ? `loadout_${stat}` : `upgrade_${stat}`)
const resultValue = (result, stat) => result ? number.value.format(result.panel[stat]) : '—'

function relativeChange(stat) {
  const a = resultA.value?.panel[stat]
  const b = resultB.value?.panel[stat]
  if (a === undefined || b === undefined) return '—'
  return a > 0 ? signed((b / a - 1) * 100) + '%' : signed(b - a)
}

function changeClass(stat) {
  const delta = resultB.value?.panel[stat] - resultA.value?.panel[stat]
  return delta > 0 ? 'loadout-gain' : delta < 0 ? 'loadout-loss' : ''
}

function copyA() {
  const { shares, pieces } = loadoutA.value
  loadoutB.value = {
    shares: [...shares],
    pieces: Object.fromEntries(Object.entries(pieces).map(([slot, item]) => [slot, { ...item, shares: item.shares ? [...item.shares] : null }])),
  }
}
</script>

<style scoped>
.loadout-view { display: grid; gap: 14px; }
.loadout-view .view-header { margin-bottom: 0; }
.loadout-conditions, .loadout-breakdown { padding: 12px 16px; }
.loadout-conditions summary, .loadout-breakdown summary { color: var(--gold); cursor: pointer; }
.loadout-conditions summary span { margin-inline-start: 12px; font-size: .85rem; color: var(--text-muted); }
.loadout-conditions[open] { display: grid; gap: 12px; }
.loadout-conditions[open] summary { margin-bottom: 12px; }
.loadout-results, .loadout-editor-grid { display: grid; gap: 12px; }
.loadout-results { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.loadout-result { display: grid; align-content: start; gap: 6px; padding: 12px 16px; min-width: 0; }
.loadout-result strong { font-size: .9rem; }
.loadout-result output { font-weight: 600; }
.loadout-values { color: var(--text-muted); font-size: .85rem; overflow-wrap: anywhere; }
.loadout-gain { color: var(--positive, #40a878); }
.loadout-loss { color: var(--danger, #d45c5c); }
.loadout-editor-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; }
.loadout-table { overflow-x: auto; margin-top: 8px; }
.loadout-table table { width: 100%; border-collapse: collapse; }
.loadout-table :is(th, td) { padding: 6px 8px; text-align: end; white-space: nowrap; border-bottom: 1px solid var(--border-subtle); }
.loadout-table th:first-child { text-align: start; }
@media (max-width: 950px) { .loadout-results { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 700px) {
  .loadout-editor-grid { grid-template-columns: 1fr; }
  .loadout-conditions summary span { display: block; margin-inline-start: 0; }
  .loadout-result { padding: 10px; }
}
</style>
