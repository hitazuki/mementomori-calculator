import source from '../constants/equipmentCharacters.json?raw'
import { EQUIPMENT_UPGRADE_DATA } from './equipmentUpgradeCalc.js'

const { profiles, coefficients, weaponCurves } = JSON.parse(source)
export const DEFAULT_EQUIPMENT_CHARACTER = 27
export const DEFAULT_EQUIPMENT_RARITY = 16384

export function equipmentCharacterRarities(id) {
  const profile = profiles[id]
  if (!profile) return []
  return Object.keys(coefficients[profile.initialRarity]).map(Number)
    .filter(rarity => rarity >= profile.initialRarity && rarity <= profile.maxRarity)
}

export function equipmentRarityLabel(rarity) {
  const base = { 1: 'N', 2: 'R', 4: 'R+', 8: 'SR', 16: 'SR+', 32: 'SSR', 64: 'SSR+', 128: 'UR', 256: 'UR+', 512: 'LR' }
  return base[rarity] ?? `LR+${Math.log2(rarity / 512)}`
}

export function equipmentCharacterWeaponTiers(id, seriesId) {
  const index = profiles[id]?.weaponCurve
  return weaponCurves[index]?.[seriesId] ?? []
}

export function equipmentCharacterPanel(id, rarity, level, staminaBonus = 0, hpBonus = 0) {
  if (!equipmentCharacterRarities(id).includes(rarity)
    || !Number.isInteger(level)
    || ![staminaBonus, hpBonus].every(value => Number.isFinite(value) && value >= 0)) return null
  const potential = EQUIPMENT_UPGRADE_DATA.cordiePreset.potentialByLevel[level]
  if (!potential) return null
  const { initialRarity, weights, weightTotal, offsets, mainStat } = profiles[id]
  const [m, b] = coefficients[initialRarity][rarity]
  const total = potential * m + b
  const [str, mag, dex, baseSta] = weights.map(weight => Math.floor(total * weight / weightTotal))
  const [def, attackOffset, critOffset, physicalOffset, magicOffset] = offsets
  const sta = baseSta * (1 + staminaBonus / 100)
  const stats = { str, mag, dex, sta }
  return {
    ...stats, characterId: id, mainStat, def,
    pdef: Math.max(0, str + physicalOffset), mdef: Math.max(0, mag + magicOffset),
    hp: sta * 10 * (1 + hpBonus / 100), atk: Math.max(0, stats[mainStat] + attackOffset),
    crit: Math.max(0, dex / 2 + critOffset),
  }
}
