<template>
  <div class="equipment-character">
    <details :open="open" @toggle="open = $event.target.open">
      <summary>
        <CharacterCatalogImage :path="characterThumbnailPath(characterId)" :fallback="selectionLabel.slice(0, 1)" />
        <span><small>{{ t('equipmentChooseCharacter') }}</small><strong>{{ selectionLabel }}</strong></span>
      </summary>
      <div v-if="open" class="equipment-character-menu">
        <div class="equipment-character-filters">
          <select v-model.number="element" class="form-select" :aria-label="t('raidElementFilter')">
            <option v-for="(key, index) in elements" :key="key" :value="index">{{ t(key) }}</option>
          </select>
          <input v-model="search" type="search" class="form-input" :aria-label="t('catalogSearch')" :placeholder="t('catalogSearch')">
        </div>
        <p v-if="loading" role="status">{{ t('catalogLoading') }}</p>
        <button v-else-if="error" type="button" class="btn btn-secondary" @click="load">{{ t('catalogRetry') }}</button>
        <p v-else-if="!filtered.length" role="status">{{ t('catalogEmpty') }}</p>
        <div v-else class="equipment-character-grid">
          <button v-for="character in filtered" :key="character.id" type="button" class="btn btn-ghost"
            :aria-pressed="character.id === characterId" @click="choose(character.id)">
            <CharacterCatalogImage :path="characterThumbnailPath(character.id)" :fallback="character.name.slice(0, 1)" />
            <span><small v-if="character.title">{{ character.title }}</small><strong>{{ character.name }}</strong></span>
          </button>
        </div>
      </div>
    </details>
    <label>{{ t('equipmentCharacterRarity') }}
      <select v-model.number="rarity" class="form-select">
        <option v-for="value in rarities" :key="value" :value="value">{{ equipmentRarityLabel(value) }}</option>
      </select>
    </label>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import CharacterCatalogImage from './CharacterCatalogImage.vue'
import { useEquipmentCharacterCatalog } from '../composables/useEquipmentCharacterCatalog.js'
import { useEquipmentConditions } from '../composables/useEquipmentConditions.js'
import { equipmentCharacterRarities, equipmentRarityLabel } from '../engine/equipmentCharacterStats.js'
import { filterCharacters } from '../utils/characterCatalog.js'
import { characterThumbnailPath } from '../utils/imageAssets.js'

const { t } = useI18n()
const { characterId, rarity, rarities, selectCharacter } = useEquipmentConditions()
const { characters, loading, error, load, selectionLabel } = useEquipmentCharacterCatalog()
const elements = ['catalogAll', 'raidElementBlue', 'raidElementRed', 'raidElementGreen', 'raidElementYellow', 'raidElementLight', 'raidElementDark','raidElementStar']
const open = ref(false)
const element = ref(0)
const search = ref('')
const filtered = computed(() => filterCharacters(characters.value, { element: element.value, search: search.value })
  .filter(character => equipmentCharacterRarities(character.id).length))

function choose(id) {
  selectCharacter(id)
  open.value = false
}
</script>

<style scoped>
.equipment-character { display: grid; grid-template-columns: minmax(0, 1fr) minmax(110px, 160px); gap: 12px; margin-bottom: 12px; }
.equipment-character details { min-width: 0; }
.equipment-character summary, .equipment-character-grid button { display: flex; align-items: center; gap: 8px; text-align: left; }
.equipment-character summary { cursor: pointer; color: var(--gold); }
.equipment-character summary :deep(.catalog-image), .equipment-character-grid :deep(.catalog-image) { width: 38px; height: 38px; }
.equipment-character :is(summary, button) span { min-width: 0; }
.equipment-character :is(summary, button) :is(small, strong) { display: block; overflow-wrap: anywhere; }
.equipment-character label { display: grid; align-content: start; gap: 5px; font-size: .85rem; }
.equipment-character-menu { margin-top: 8px; }
.equipment-character-filters, .equipment-character-grid { display: grid; gap: 8px; }
.equipment-character-filters { grid-template-columns: minmax(90px, 150px) minmax(0, 1fr); margin-bottom: 8px; }
.equipment-character-grid { grid-template-columns: repeat(auto-fill, minmax(135px, 1fr)); max-height: 288px; overflow-y: auto; padding: 2px; }
.equipment-character-grid button { padding: 5px; min-width: 0; }
.equipment-character-grid button[aria-pressed="true"] { border-color: var(--gold); }
@media (max-width: 600px) {
  .equipment-character { grid-template-columns: minmax(0, 1fr); }
  .equipment-character label { max-width: 180px; }
}
</style>
