import test from 'node:test'
import assert from 'node:assert/strict'
import { buildEquipmentLoadout } from '../src/engine/equipmentLoadoutCalc.js'
import { cordiePanel, DEFAULT_UPGRADE_PANEL, EQUAL_REFORGE } from '../src/engine/equipmentUpgradeCalc.js'

const conditions = { ...DEFAULT_UPGRADE_PANEL, level: 470, enemyLevel: 470, staminaBonus: 0, hpBonus: 0 }
const cordie = cordiePanel(470, 0, 0)
const baseline = { ...cordie, mainStat: 'dex', atk: cordie.dex, crit: cordie.dex / 2 }
const piece = (seriesId, level = 240, reinforcement = level, exclusive = false) => ({ seriesId, level, reinforcement, exclusive })
const weapon = piece(14, 470, 470, true)

test('mixed sets and six LR pieces apply only the unlocked set effects', () => {
  const before = buildEquipmentLoadout(baseline, conditions, {
    weapon, head: piece(14), accessory: piece(13), body: piece(13), hands: piece(10, 470), feet: piece(10, 470),
  }, [15, 15, 55, 15])
  const after = buildEquipmentLoadout(baseline, conditions, {
    weapon, head: piece(14), accessory: piece(14), body: piece(14), hands: piece(14), feet: piece(14),
  }, [15, 15, 55, 15])
  assert.deepEqual(before.sets.map(set => [set.id, set.effects.map(effect => effect.value)]), [[10, [6]], [13, [16]], [14, [7000]]])
  assert.deepEqual(after.sets[0].effects.map(effect => [effect.count, effect.stat, effect.value]), [[2, 'pen', 7000], [4, 'sta', 30], [6, 'atk', 20]])
  assert.equal(before.panel.pen, after.panel.pen)
  assert.equal(Math.round(before.panel.atk), 15327621)
  assert.equal(Math.round(after.panel.atk), 15134573)
  assert.equal(Math.round(after.panel.physEhp), 86008414)
  assert.equal(Math.round(after.panel.magEhp), 83198339)
})

test('reinforcement level affects only the base effect and overrides affect the piece allocation', () => {
  const a = buildEquipmentLoadout(baseline, conditions, { hands: piece(10, 470, 240) }, EQUAL_REFORGE)
  const b = buildEquipmentLoadout(baseline, conditions, { hands: piece(10, 470, 470) }, EQUAL_REFORGE)
  assert.equal(a.panel.atk, b.panel.atk)
  assert.equal(a.panel.hp, b.panel.hp)
  assert.ok(b.panel.def > a.panel.def)
  const c = buildEquipmentLoadout(baseline, conditions, { hands: { ...piece(10, 470, 470), shares: [15, 15, 55, 15] } }, EQUAL_REFORGE)
  assert.ok(c.panel.atk > b.panel.atk)
  assert.ok(c.panel.hp < b.panel.hp)
  assert.equal(buildEquipmentLoadout(baseline, conditions, { hands: piece(10, 470, 471) }, EQUAL_REFORGE), null)
})

test('critical rating adds half the gear dexterity before applying the set bonus', () => {
  const custom = { ...baseline, crit: 1000 }
  const hands = { ...piece(11), shares: [15, 15, 55, 15] }
  const a = buildEquipmentLoadout(custom, conditions, { hands }, EQUAL_REFORGE)
  const b = buildEquipmentLoadout(custom, conditions, { hands, feet: hands }, EQUAL_REFORGE)
  const gearDex = a.panel.dex - custom.dex
  assert.equal(a.panel.crit, 1000 + gearDex / 2)
  assert.equal(b.panel.crit, (1000 + gearDex) * 1.12)
})
