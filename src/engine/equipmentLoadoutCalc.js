import { calcDamageRate } from './damageCalc.js'
import { getCoeffByLevel } from '../constants/levelTable.js'
import { DEFAULT_EQUIPMENT_CHARACTER, equipmentCharacterWeaponTiers } from './equipmentCharacterStats.js'
import { allocateReforge, CHARACTER_LEVEL_RANGE, EQUIPMENT_SLOTS, EQUIPMENT_UPGRADE_DATA, FOUR_STATS } from './equipmentUpgradeCalc.js'

const factor = percent => 1 + percent / 100
const nonnegative = value => Number.isFinite(value) && value >= 0

export function loadoutTiers(slot, seriesId, exclusive = false, data = EQUIPMENT_UPGRADE_DATA, characterId = DEFAULT_EQUIPMENT_CHARACTER) {
  if (exclusive) return slot === 'weapon' ? equipmentCharacterWeaponTiers(characterId, seriesId) : []
  return data.series.find(series => series.id === seriesId)?.slots[slot]?.rows ?? []
}

export function buildEquipmentLoadout(baseline, conditions, pieces, shares, data = EQUIPMENT_UPGRADE_DATA) {
  const { level, enemyLevel, pen, pmPen, staminaBonus, hpBonus } = conditions
  if (![level, enemyLevel].every(value => Number.isInteger(value) && value >= CHARACTER_LEVEL_RANGE[0] && value <= CHARACTER_LEVEL_RANGE[1])
    || ![pen, pmPen, hpBonus, staminaBonus, baseline.hp, baseline.atk, baseline.crit, baseline.sta, baseline.def, baseline.pdef, baseline.mdef].every(nonnegative)
    || baseline.hp <= 0 || !['str', 'mag', 'dex'].includes(baseline.mainStat)) return null

  const gear = { atk: 0, def: 0, pdef: 0, mdef: 0, debuffRes: 0, str: 0, mag: 0, dex: 0, sta: 0 }
  const counts = new Map()
  for (const [slot, stat] of Object.entries(EQUIPMENT_SLOTS)) {
    const piece = pieces[slot]
    if (!piece?.seriesId) continue
    const row = loadoutTiers(slot, piece.seriesId, piece.exclusive, data, baseline.characterId).find(tier => tier[0] === piece.level)
    const coefficient = data.coefficients[piece.reinforcement]
    if (!row || piece.level > level || !Number.isInteger(piece.reinforcement) || piece.reinforcement < 0 || piece.reinforcement > piece.level
      || !Number.isFinite(coefficient) || coefficient <= 0) return null
    const allocation = piece.shares ?? shares
    if (allocation.length !== 4 || !allocation.every(value => nonnegative(value) && value <= 60)
      || Math.abs(allocation.reduce((sum, value) => sum + value, 0) - 100) > 1e-7) return null
    counts.set(piece.seriesId, (counts.get(piece.seriesId) ?? 0) + 1)
    gear[stat] += row[1] * coefficient
    const points = allocateReforge(row[3], allocation)
    FOUR_STATS.forEach((key, index) => { gear[key] += points[index] })
  }

  const modifiers = { atk: 0, hp: 0, def: 0, sta: 0, pen: 0, crit: 0 }
  const sets = data.series.filter(series => counts.has(series.id)).map(series => {
    const count = counts.get(series.id)
    const effects = series.effects.filter(effect => count >= effect.count)
    for (const { stat, value } of effects) modifiers[stat] += value
    return { id: series.id, names: series.names, count, effects }
  })

  const sta = (baseline.sta + gear.sta) * factor(staminaBonus + modifiers.sta)
  const panel = {
    atk: (baseline.atk + gear.atk + gear[baseline.mainStat]) * factor(modifiers.atk),
    hp: (baseline.hp + (sta - baseline.sta) * 10) * factor(hpBonus + modifiers.hp),
    def: (baseline.def + gear.def) * factor(modifiers.def),
    pdef: baseline.pdef + gear.pdef + gear.str,
    mdef: baseline.mdef + gear.mdef + gear.mag,
    str: (baseline.str ?? 0) + gear.str, mag: (baseline.mag ?? 0) + gear.mag, dex: (baseline.dex ?? 0) + gear.dex, sta,
    crit: (baseline.crit + gear.dex / 2) * factor(modifiers.crit),
    critRes: sta / 2, debuffRes: gear.debuffRes, pen: modifiers.pen,
  }
  const defender = getCoeffByLevel(level)
  const attacker = getCoeffByLevel(enemyLevel)
  const pass = calcDamageRate(panel.def, pen, defender.cDef, attacker.cPen)
  panel.physEhp = panel.hp / (pass * calcDamageRate(panel.pdef, pmPen, defender.cPdef, attacker.cPmPen))
  panel.magEhp = panel.hp / (pass * calcDamageRate(panel.mdef, pmPen, defender.cMdef, attacker.cPmPen))
  return Object.values(panel).every(Number.isFinite) ? { panel, sets } : null
}
