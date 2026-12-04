import test from 'node:test'
import assert from 'node:assert/strict'
import { cordiePanel } from '../src/engine/equipmentUpgradeCalc.js'
import { equipmentCharacterPanel, equipmentCharacterRarities, equipmentCharacterWeaponTiers, equipmentRarityLabel } from '../src/engine/equipmentCharacterStats.js'

test('shared character presets recompute the panel by rarity and use the job main stat', () => {
  const cordie = equipmentCharacterPanel(27, 16384, 500)
  assert.equal(cordie.hp, cordiePanel(500, 0, 0).hp)
  assert.equal(cordie.mainStat, 'dex')
  assert.equal(cordie.atk, cordie.dex + 4)
  const florence = equipmentCharacterPanel(8, 16384, 500)
  assert.equal(florence.mainStat, 'str')
  assert.equal(florence.atk, florence.str + 3)
  assert.ok(equipmentCharacterPanel(8, 8, 500).hp < florence.hp)
  assert.equal(equipmentCharacterPanel(8, 1, 500), null)
  assert.equal(equipmentCharacterPanel(99999, 16384, 500), null)
  assert.equal(equipmentRarityLabel(equipmentCharacterRarities(27).at(-1)), 'LR+9')
})

test('character-specific weapon lookup never returns Cordie gear for a character without a weapon', () => {
  assert.deepEqual(equipmentCharacterWeaponTiers(27, 14).find(row => row[0] === 470), [470, 543734, null, 681178])
  assert.ok(equipmentCharacterWeaponTiers(8, 14).length > 0)
  assert.deepEqual(equipmentCharacterWeaponTiers(99999, 14), [])
})
