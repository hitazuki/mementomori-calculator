import {
  RAID_ELEMENTS, RAID_STATUS_CLASSES, bossStatusEffect, conditionalValue, hook, normalMagic, statusEffect,
} from '../shared.js'

const unremovable = RAID_STATUS_CLASSES.UNREMOVABLE_STATE
const shieldId = 'winter-tillie-shield'
const selfDamage = { type: 'emitEvent', event: 'selfDamage' }
const selfDamageHook = hook('beforeDamage', [selfDamage, selfDamage])
const openingAttack = {
  id: 'winter-tillie-attack', effectGroupId: 15800330101, nameKey: 'raidBuffWinterTilliePrayer',
  duration: 4, statusClass: unremovable,
  symbolicModifiers: [{ kind: 'sourceAttackOverTargetAttack', coefficient: 0.5, sourceId: 158 }],
}
const openingDefenseAndAccuracy = {
  id: 'winter-tillie-defense-accuracy', effectGroupId: 15800320101, nameKey: 'raidBuffWinterTillieDefenseAccuracy',
  duration: 4, statusClass: unremovable,
}
const shield = {
  id: shieldId, effectGroupId: 15800400101, nameKey: 'raidBuffWinterTillieShield',
  duration: 4, statusClass: unremovable,
}

export default {
  id: 158, nameKey: 'raidCharWinterTillie', speed: 3414, element: RAID_ELEMENTS.RED, normal: normalMagic,
  permanentModifiers: [], derivedModifiers: [],
  hooks: [
    hook('battleStart', [
      statusEffect({ ...openingAttack, target: 'self' }),
      statusEffect({ ...openingDefenseAndAccuracy, target: 'self' }),
      statusEffect({ ...openingAttack, target: 'adjacent', targetCount: 2 }),
      statusEffect({ ...openingDefenseAndAccuracy, target: 'adjacent', targetCount: 2 }),
      statusEffect({
        id: 'winter-tillie-barrier', effectGroupId: 15800430201, nameKey: 'raidBuffWinterTillieBarrier',
        target: 'self', duration: null, statusClass: unremovable,
      }),
    ]),
    hook('actionEnd', [
      statusEffect({ ...shield, target: 'self' }),
      statusEffect({ ...shield, target: 'adjacent', targetCount: 2 }),
    ], { condition: { type: 'roundAtMost', round: 1 }, onceKey: shieldId }),
  ],
  ignoredKeys: [
    'raidIgnoredDefenseBuff', 'raidIgnoredHitRateUp', 'raidIgnoredBarrierDamageNullification', 'raidIgnoredWinterTillieShieldAmount',
  ],
  skills: {
    s1: {
      key: 's1', nameKey: 'raidSkillWinterTillieS1', cooldown: 4, damageType: 'mag',
      hooks: [
        selfDamageHook,
        hook('beforeDamage', [bossStatusEffect({
          id: 'winter-tillie-defense-down', effectGroupId: 15800120202, nameKey: 'raidDebuffWinterTillieDefenseDown',
          durationRounds: 4, defenseRatePerStack: -0.25,
        })]),
      ],
      damageSteps: [{
        enemyTarget: { type: 'randomGroup', count: 5 }, originalTargetCount: 5,
        stat: 'ATK', percent: 650, hits: 1, damageType: 'mag',
      }],
    },
    s2: {
      key: 's2', nameKey: 'raidSkillWinterTillieS2', cooldown: 4, damageType: 'mag',
      hooks: [selfDamageHook],
      damageSteps: [{
        enemyTarget: { type: 'randomHit' }, stat: 'ATK', hits: 5, damageType: 'mag',
        percent: conditionalValue({ type: 'actorHasStatus', statusId: shieldId }, 880, 440),
      }],
    },
  },
}
