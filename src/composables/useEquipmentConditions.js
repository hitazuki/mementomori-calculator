import { computed, reactive, ref } from 'vue'
import { cordiePanel, DEFAULT_UPGRADE_PANEL } from '../engine/equipmentUpgradeCalc.js'

const { level, pen, pmPen, def, pdef, mdef } = DEFAULT_UPGRADE_PANEL
const panel = reactive({ level, pen, pmPen, staminaBonus: 0, hpBonus: 0 })
const panelMode = ref('cordie')
const sameLevel = ref(true)
const enemyLevel = ref(level)
const upgradeCustom = reactive({ hp: 75000000, def, pdef, mdef })
const loadoutCustom = reactive({ hp: 30000000, atk: 4000000, crit: 2000000, sta: 3000000, def: 7, pdef, mdef, mainStat: 'dex' })
const combat = computed(() => ({ ...panel, enemyLevel: sameLevel.value ? panel.level : enemyLevel.value }))
const upgradeBaseline = computed(() => panelMode.value === 'cordie'
  ? cordiePanel(panel.level, panel.staminaBonus, panel.hpBonus) ?? {}
  : upgradeCustom)
const loadoutBaseline = computed(() => {
  if (panelMode.value === 'custom') return loadoutCustom
  const preset = cordiePanel(panel.level, 0, 0)
  return preset ? { ...preset, atk: preset.dex, crit: preset.dex / 2, mainStat: 'dex' } : {}
})

export function useEquipmentConditions() {
  return { panel, panelMode, sameLevel, enemyLevel, combat, upgradeCustom, loadoutCustom, upgradeBaseline, loadoutBaseline }
}
