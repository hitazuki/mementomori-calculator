<template>
    <EquipmentCharacterPicker v-if="panelMode === 'preset'" />
    <div class="conditions-fields">
      <label>{{ t('upgradePanelSource') }}
        <select v-model="panelMode" class="form-select">
          <option value="preset">{{ t('equipmentCharacterPreset') }}</option>
          <option value="custom">{{ t('upgradeCustom') }}</option>
        </select>
      </label>
      <label>{{ t('upgradeLevel') }}
        <input v-model.number="panel.level" class="form-input" type="number" :min="CHARACTER_LEVEL_RANGE[0]" :max="CHARACTER_LEVEL_RANGE[1]" step="1">
      </label>
      <label v-for="stat in comparisonStats" :key="stat">
        {{ t(`upgrade_${stat}`) }}
        <input v-if="panelMode === 'custom'" v-model.number="custom[stat]" class="form-input" type="number" :min="stat === 'hp' ? 1 : 0" step="1">
        <output v-else>{{ number(baseline[stat]) }}</output>
      </label>
      <label v-for="field in sharedFields" :key="field.key">{{ t(field.label) }}
        <input v-model.number="panel[field.key]" class="form-input" type="number" min="0" :step="field.step">
      </label>
      <label class="conditions-check"><input v-model="sameLevel" type="checkbox">{{ t('upgradeSameLevel') }}</label>
      <label v-if="!sameLevel">{{ t('upgradeEnemyLevel') }}<input v-model.number="enemyLevel" class="form-input" type="number" :min="CHARACTER_LEVEL_RANGE[0]" :max="CHARACTER_LEVEL_RANGE[1]" step="1"></label>
          <label v-if="loadout && panelMode === 'custom'">{{ t('loadoutMainStat') }}
        <select v-model="loadoutCustom.mainStat" class="form-select">
          <option v-for="stat in ['str', 'mag', 'dex']" :key="stat" :value="stat">{{ t(`upgrade_${stat}`) }}</option>
        </select>
      </label>
    </div>
    <p v-if="panelMode === 'preset'" class="conditions-preview">
      <span v-for="stat in FOUR_STATS" :key="stat">{{ t(`upgrade_${stat}`) }} {{ number(baseline[stat]) }}</span>
    </p>
    <p class="view-desc conditions-hint">{{ t(panelMode === 'preset' ? 'upgradePresetHint' : loadout ? 'loadoutCustomHint' : 'upgradeCustomHint') }}</p>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import EquipmentCharacterPicker from './EquipmentCharacterPicker.vue'
import { CHARACTER_LEVEL_RANGE, FOUR_STATS, UPGRADE_STATS } from '../engine/equipmentUpgradeCalc.js'
import { useEquipmentConditions } from '../composables/useEquipmentConditions.js'

const { loadout } = defineProps({ loadout: Boolean })
const { t, locale } = useI18n()
const { panel, panelMode, sameLevel, enemyLevel, loadoutCustom, upgradeCustom, upgradeBaseline, loadoutBaseline } = useEquipmentConditions()
const custom = computed(() => loadout ? loadoutCustom : upgradeCustom)
const baseline = computed(() => loadout ? loadoutBaseline.value : upgradeBaseline.value)
const comparisonStats = computed(() => loadout && panelMode.value === 'custom' ? ['hp', 'atk', 'crit', 'sta', ...UPGRADE_STATS] : ['hp', ...UPGRADE_STATS])
const sharedFields = [
  { key: 'staminaBonus', label: 'upgradeStaminaBonus', step: 0.1 }, { key: 'hpBonus', label: 'upgradeHpBonus', step: 0.1 },
  { key: 'pen', label: 'upgradePen', step: 1 }, { key: 'pmPen', label: 'upgradePmPen', step: 1 },
]
const format = computed(() => new Intl.NumberFormat(locale.value, { maximumFractionDigits: 2 }))
const number = value => Number.isFinite(value) ? format.value.format(value) : '—'
</script>

<style scoped>
.conditions-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
.conditions-fields label { display: flex; flex-direction: column; gap: 4px; min-width: 0; font-size: .85rem; }
.conditions-fields .conditions-check { flex-direction: row; align-items: center; }
.conditions-preview { display: flex; flex-wrap: wrap; gap: 8px 16px; }
.conditions-preview, .conditions-hint { margin: 0; }
</style>
