import { computed, reactive, ref } from 'vue'
import { DEFAULT_UPGRADE_PANEL } from '../engine/equipmentUpgradeCalc.js'
import { DEFAULT_EQUIPMENT_CHARACTER, DEFAULT_EQUIPMENT_RARITY, equipmentCharacterPanel, equipmentCharacterRarities } from '../engine/equipmentCharacterStats.js'

const { level, pen, pmPen, def, pdef, mdef } = DEFAULT_UPGRADE_PANEL
const panel = reactive({ level, pen, pmPen, staminaBonus: 0, hpBonus: 0 })
const panelMode = ref('preset')
const characterId = ref(DEFAULT_EQUIPMENT_CHARACTER)
const rarity = ref(DEFAULT_EQUIPMENT_RARITY)
const rarities = computed(() => equipmentCharacterRarities(characterId.value))
const sameLevel = ref(true)
const enemyLevel = ref(level)
const upgradeCustom = reactive({ hp: 75000000, def, pdef, mdef })
const loadoutCustom = reactive({ hp: 30000000, atk: 4000000, crit: 2000000, sta: 3000000, def: 7, pdef, mdef, mainStat: 'dex' })
const combat = computed(() => ({ ...panel, enemyLevel: sameLevel.value ? panel.level : enemyLevel.value }))
const upgradeBaseline = computed(() => panelMode.value === 'preset'
  ? equipmentCharacterPanel(characterId.value, rarity.value, panel.level, panel.staminaBonus, panel.hpBonus) ?? {}
  : upgradeCustom)
const loadoutBaseline = computed(() => {
  if (panelMode.value === 'custom') return { ...loadoutCustom, characterId: characterId.value }
  return equipmentCharacterPanel(characterId.value, rarity.value, panel.level) ?? {}
})

function selectCharacter(id) {
  const available = equipmentCharacterRarities(id)
  if (!available.length) return
  characterId.value = id
  if (!available.includes(rarity.value)) rarity.value = available.includes(DEFAULT_EQUIPMENT_RARITY) ? DEFAULT_EQUIPMENT_RARITY : available.at(-1)
}

export function useEquipmentConditions() {
  return { panel, panelMode, characterId, rarity, rarities, selectCharacter, sameLevel, enemyLevel, combat, upgradeCustom, loadoutCustom, upgradeBaseline, loadoutBaseline }
}
