import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { DEFAULT_EQUIPMENT_CHARACTER, equipmentRarityLabel } from '../engine/equipmentCharacterStats.js'
import { loadCharacterCatalogIndex } from '../utils/characterCatalog.js'
import { useEquipmentConditions } from './useEquipmentConditions.js'

export function useEquipmentCharacterCatalog() {
  const { t, locale } = useI18n()
  const { characterId, rarity, panelMode } = useEquipmentConditions()
  const characters = ref([])
  const loading = ref(false)
  const error = ref(false)
  let request = 0
  async function load() {
    const version = ++request
    loading.value = true
    error.value = false
    try {
      const data = await loadCharacterCatalogIndex(locale.value)
      if (version === request) characters.value = data.characters
    } catch {
      if (version === request) error.value = true
    } finally {
      if (version === request) loading.value = false
    }
  }
  watch(locale, load, { immediate: true })

  const selected = computed(() => characters.value.find(character => character.id === characterId.value))
  const selectionLabel = computed(() => {
    if (panelMode.value === 'custom') return t('upgradeCustom')
    if (!selected.value && characterId.value === DEFAULT_EQUIPMENT_CHARACTER && rarity.value === 16384) return t('upgradeCordie')
    const name = selected.value ? [selected.value.title, selected.value.name].filter(Boolean).join(' ') : `#${characterId.value}`
    return `${name} ${equipmentRarityLabel(rarity.value)}`
  })
  return { characters, selected, loading, error, load, selectionLabel }
}
