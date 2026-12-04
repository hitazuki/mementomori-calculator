import fs from 'node:fs'
import path from 'node:path'
import { requireMasterDirectory } from './lib/masterDirectory.mjs'

const usage = 'node scripts/generate_equipment_characters.mjs <master-directory> [equipment-master-directory] [--check]'
const directory = requireMasterDirectory(process.argv[2], usage)
const gearDirectory = process.argv[3] && process.argv[3] !== '--check' ? requireMasterDirectory(process.argv[3], usage) : directory
const read = (name, root = directory) => JSON.parse(fs.readFileSync(path.join(root, `${name}MB.json`), 'utf8')).filter(row => !row.IsIgnore)
const coefficients = {}
for (const row of read('CharacterPotentialCoefficient')) {
  const { m, b } = row.RarityCoefficientInfo
  if (!Number.isFinite(m) || m <= 0 || !Number.isFinite(b)) throw new Error('Invalid rarity coefficient')
  const ranks = coefficients[row.InitialRarityFlags] ??= {}
  ranks[row.RarityFlags] = [m, b]
}

const rarityBonusByCollection = new Map()
for (const level of read('CharacterCollectionLevel')) {
  rarityBonusByCollection.set(level.CollectionId, Math.max(rarityBonusByCollection.get(level.CollectionId) ?? 0, level.CharacterRarityBonus ?? 0))
}
const bonuses = new Map()
for (const collection of read('CharacterCollection')) {
  for (const id of collection.RequiredCharacterIds) bonuses.set(id, (bonuses.get(id) ?? 0) + (rarityBonusByCollection.get(collection.Id) ?? 0))
}

const effects = new Map(read('EquipmentExclusiveEffect').map(row => [row.Id, row.CharacterId]))
const gearByCharacter = new Map()
for (const row of read('Equipment', gearDirectory)) {
  if (row.Category !== 3 || row.SlotType !== 1 || row.EquipmentLv > 1000 || ![12, 13, 14].includes(row.EquipmentSetId)) continue
  const characterId = effects.get(row.ExclusiveEffectId)
  if (!characterId) continue
  const stat = row.BattleParameterChangeInfo
  if (stat.BattleParameterType !== 2 || stat.ChangeParameterType !== 1 || !Number.isSafeInteger(stat.Value) || !Number.isSafeInteger(row.AdditionalParameterTotal)) throw new Error('Invalid character weapon')
  const series = gearByCharacter.get(characterId) ?? {}
  const tiers = series[row.EquipmentSetId] ??= []
  tiers.push([row.EquipmentLv, stat.Value, null, row.AdditionalParameterTotal])
  gearByCharacter.set(characterId, series)
}
const weaponCurves = []
const curveIds = new Map()
const profiles = {}
const jobs = { 1: 'str', 2: 'dex', 4: 'mag' }
for (const row of read('Character').sort((a, b) => a.Id - b.Id)) {
  const initialRarity = row.RarityFlags
  const mainStat = jobs[row.JobFlags]
  const stats = row.BaseParameterCoefficient
  const weights = [stats.Muscle, stats.Intelligence, stats.Energy, stats.Health]
  const weightTotal = row.BaseParameterGrossCoefficient
  if (!coefficients[initialRarity] || !mainStat || !Number.isSafeInteger(weightTotal) || weightTotal <= 0
    || !weights.every(value => Number.isSafeInteger(value) && value > 0)) throw new Error(`Invalid character ${row.Id}`)
  const { Defense, AttackPower, Critical, PhysicalDamageRelax, MagicDamageRelax } = row.InitialBattleParameter
  const maxRarity = initialRarity === 8 ? 16384 * 2 ** (bonuses.get(row.Id) ?? 0) : initialRarity === 2 ? 64 : 1
  const gear = gearByCharacter.get(row.Id)
  let weaponCurve = null
  if (gear) {
    for (const tiers of Object.values(gear)) {
      tiers.sort((a, b) => a[0] - b[0])
      if (new Set(tiers.map(tier => tier[0])).size !== tiers.length) throw new Error(`Duplicate weapon level for ${row.Id}`)
    }
    const signature = JSON.stringify(gear)
    if (!curveIds.has(signature)) {
      curveIds.set(signature, weaponCurves.length)
      weaponCurves.push(gear)
    }
    weaponCurve = curveIds.get(signature)
  }
  profiles[row.Id] = { initialRarity, maxRarity, mainStat, weights, weightTotal, offsets: [Defense, AttackPower, Critical, PhysicalDamageRelax, MagicDamageRelax], weaponCurve }
}

const output = JSON.stringify({ profiles, coefficients, weaponCurves }) + '\n'
const target = new URL('../src/constants/equipmentCharacters.json', import.meta.url)
if (process.argv.includes('--check')) {
  if (fs.readFileSync(target, 'utf8').replace(/\r\n/g, '\n') !== output) throw new Error('Equipment character data needs regeneration')
} else fs.writeFileSync(target, output)
