import fs from 'node:fs'
import { writeGeneratedFile } from './lib/writeGeneratedFile.mjs'
import { outputCalibrationReference, outputCalibrationReport } from './lib/characterOutputCalibration.mjs'
import { teamCareReference } from './lib/characterTeamCare.mjs'
import { createHash } from 'node:crypto'
import { stageReference } from './lib/characterRatingV6.mjs'
import { weaponReference } from './lib/characterRatingV5.mjs'
import { defenseInitiative } from './lib/characterInitiative.mjs'
import { fourEvents } from '../doc/character-ratings/v6/four-events.mjs'
import { characterOutputRole } from './lib/characterOutputRole.mjs'
import { targetAvoidance } from '../doc/character-ratings/v6/target-avoidance.mjs'
import { outputCopy, outputReasonOverrides, cleanRatingCopy } from '../doc/character-ratings/v6/copy.mjs'
import { RATING_AXES, RATING_VERSION, ratingSource } from '../src/utils/characterRatings.js'
import { compareSurvival } from '../src/utils/characterSurvival.js'
import { lower, opening, upper, quick, defenseScores, lateCost, reviewNotes } from '../doc/character-ratings/v6/stages.mjs'
import { readCharacterCatalog } from './lib/characterCatalog.mjs'
import { newCharacters } from '../doc/character-ratings/v6/new-characters.mjs'
import { auxiliaryReviews } from '../doc/character-ratings/v6/auxiliary.mjs'
import { sourceUpdates } from '../doc/character-ratings/v6/source-updates.mjs'
import { referenceFor } from './lib/characterRatingV5.mjs'
import { survivalCalibrationReference, survivalCalibrationReport } from './lib/characterSurvivalCalibration.mjs'
import { panelSurvivalStates } from './lib/characterPanelSurvival.mjs'
import { CHARACTER_RATING_PANEL } from '../src/utils/characterRatingPanel.js'
import { panelBaseline, panelCalibrationReport } from './lib/characterPanelReport.mjs'

const root=new URL('../',import.meta.url), read=p=>JSON.parse(fs.readFileSync(new URL(p,root),'utf8'))
const catalog=readCharacterCatalog(new URL('public/data/character-catalog/',root)).characters
const teamCare=read('doc/character-ratings/v6/team-care.json')
const previous=read('doc/character-ratings/v5/review.json').records
const folder=new URL('doc/character-ratings/v6/',root)
const band=(n,anchors)=>anchors.filter(v=>n>=v).length
const lateAnchors=[.1,1.5,3,5,8,12,18,26,38,55]
const burstAnchors=[.1,2,4,7,11,17,25,37.5,55,80]
const equivalent = n => `${Math.round(n*100)}%`
// Reviewed all skill levels and weapon upgrades on 2026-09-15 after MB added
// Cusie's equipment rows: LR attack +18%, defense +5%; CRIT RES is not damage reduction.
const reviewedSources={35:'2cdbaa619db4d84c5204a66a59e96a421f87c47010e671870a73efab6122582f',97:'428f278d7ea7a11f2c572aeee668d12ce7466e2137364f1050e510490245035b'}
function capacityText(states,withShield=true) {
  const range=type=>{
    const values=states.map(s=>s.comparisons[0][type][withShield?'withShield':'withoutShield'])
    const min=Math.min(...values),max=Math.max(...values)
    return Math.abs(max-min)<1e-9?equivalent(min):`${equivalent(min)}–${equivalent(max)}`
  }
  const physical=range('physical'),magic=range('magic')
  return physical===magic?physical:`物理${physical}／魔法${magic}`
}
// Five-target total is compared with a separate 3x benchmark, never with one target's total.
const roleValues=snapshots=>snapshots.map((s,i)=>s.perAction/(i?3:1))
const merge=(a={},b={})=>({...a,...b,effects:{...a.effects,...b.effects},components:{...a.components,...b.components},
  slots:Object.fromEntries(['S1','S2','N'].map(k=>[k,{...a.slots?.[k],...b.slots?.[k]}])),scenarios:{...a.scenarios,...b.scenarios}})
// Newly synced characters remain pending until an authored review exists.
const records=catalog.filter(c=>previous.some(r=>r.id===c.id)||newCharacters[c.id]).map(c=>{
  const authored=newCharacters[c.id]
  const historical=previous.find(r=>r.id===c.id)??(authored?{sourceHash:authored.sourceHash,conditions:authored.conditions,tags:authored.tags,auxiliary:authored.auxiliary,id:c.id,name:c.title+' · '+c.name,
    output:referenceFor(c,{authored}),survival:{states:authored.states,effectiveSustain:authored.lifecycle.replenishment+'；'+authored.lifecycle.afterExpiry}}:null)
  const update=sourceUpdates[c.id]
  const old=update?{...historical,...update,output:{...historical.output,...update.output}}:historical
  const hash=createHash('sha256').update(JSON.stringify(ratingSource(c))).digest('hex')
  if(!old||(old.sourceHash!==hash && hash!==reviewedSources[c.id])) throw new Error('Source changed; review stage inputs first: '+c.id)
  const weapon=weaponReference(c)
  const legacyFinite=compareSurvival(old.survival.states.map(({comparisons,...s})=>c.id===97?{...s,effects:{...s.effects,attack:weapon.attack,defense:weapon.defense,...(s.effects.shieldAttack?{shieldAttack:5}:{})}}:s))
  const finite=panelSurvivalStates(c,legacyFinite,stageReference(c,{panelVersion:CHARACTER_RATING_PANEL.version}))
  const life=targetAvoidance[c.id]??(c.id===97?{...old.output.lifecycle,activeWindow:'首回合忧蓝500%攻击盾6回合，仅一次；40%减伤常驻'}:c.id===93?
    {activeWindow:'P1开局一层屏障，抵消一次超过最大生命10%的伤害',replenishment:'屏障仅一次，不补发',afterExpiry:'屏障消耗后无抗伤或回血；主动自损持续消耗生命'}:old.output.lifecycle)
  const note=reviewNotes[c.id]??old.output.note
  const config=lower[c.id]??{}
  const stages={lower:stageReference(c,config),opening:stageReference(c,merge(config,opening[c.id])),mature:stageReference(c,{}),upper:stageReference(c,upper[c.id]??{})}
  for(const [key,stage] of Object.entries(authored?.stages??{})) stages[key]=stageReference(c,stage)
  const readiness=fourEvents[c.id]??quick[c.id]
  if(readiness) stages.quick=stageReference(c,readiness.mature?{}:merge(config,readiness.config))
  if(readiness?.upperConfig) stages.quickUpper=stageReference(c,merge(merge(config,readiness.config),readiness.upperConfig))
  const floors=roleValues(stages.lower.snapshots).map(n=>band(n,lateAnchors))
  const bases=roleValues(stages.mature.snapshots).map(n=>band(n,lateAnchors))
  const penalties=bases.map((base,i)=>Math.min(Math.max(0,base-floors[i]),lateCost[c.id]??0))
  let late=Math.max(...bases.map((base,i)=>Math.max(floors[i],base-penalties[i])))
  const openingValues=stages.opening.openingDamage.map((n,i)=>n/2/(i?3:1))
  const quickValues=(stages.quickUpper??stages.quick)?.openingDamage.map((n,i)=>n/2/(i?3:1))
  const openingBand=Math.max(...openingValues.map(n=>band(n,burstAnchors)))
  const quickBand=quickValues?Math.max(...quickValues.map(n=>band(n,burstAnchors))):0
  let burst=Math.max(openingBand,quickBand-(readiness?.penalty??0))
  const outputCalibration=outputCalibrationReference(c,stages,hash,old.output)
  ;[burst,late]=outputCalibration.scores
  const defenseBase=defenseScores[c.id]
  const calibration=survivalCalibrationReference(c.id,finite,hash)
  if(!defenseBase) throw new Error('Missing independent defensive assessments '+c.id)
  const initiative=defenseInitiative(c,defenseBase[0])
  const defense=[initiative.score,defenseBase[1]]
  const targeting=characterOutputRole(stages,c.id)
  const outputRole=targeting.label
  const rawRanges=[0,1].map(i=>({enemies:i?5:1,minimum:Math.min(...Object.values(stages).map(s=>s.snapshots[i].perAction)),maximum:Math.max(...Object.values(stages).map(s=>s.snapshots[i].perAction))}))
  const care=teamCare[c.id]?teamCareReference(teamCare[c.id]):null
  if(care && care.sourceHash!==hash) throw new Error('Team care source changed: '+c.id)
  const evidence=c.skills.map(s=>s.slot).concat('W','stats')
  const auxiliaryReview=auxiliaryReviews[c.id]
  const auxiliary=(old.auxiliary??old.axes.slice(3)).map(a=>({...a,...auxiliaryReview?.[a.key]}))
  const values=[burst,late,...defense,...auxiliary.map(a=>a.key==='protection'&&care?care.score:a.key==='protection'&&c.id===97?7:a.score)]
  const peak=Math.max(...finite.map(s=>Math.min(s.comparisons[0].physical.withShield,s.comparisons[0].magic.withShield)))
  const hasShield=finite.some(s=>s.comparisons[0].physical.factors.shield>0)
  const outputDetail=outputCopy[c.id]??old.output.growth?.detail??note
  const reasons=[
    `等效技能倍率（前两行动合计）：单敌${equivalent(stages.opening.openingDamage[0])}、五敌总计${equivalent(stages.opening.openingDamage[1])}。${readiness?`短期技能合计（单敌/五敌）：${equivalent(stages.quick.openingDamage[0])}/${equivalent(stages.quick.openingDamage[1])}${stages.quickUpper?`，上界${equivalent(stages.quickUpper.openingDamage[0])}/${equivalent(stages.quickUpper.openingDamage[1])}`:''}；${readiness.reason}`:c.id===8?'S1先降抗暴，首轮96%暴率、期望近10段，成长仅补强。':outputDetail}`,
    `等效技能倍率（每行动，基础→后期）：单敌${equivalent(stages.lower.snapshots[0].perAction)}→${equivalent(stages.mature.snapshots[0].perAction)}；五敌总计${equivalent(stages.lower.snapshots[1].perAction)}→${equivalent(stages.mature.snapshots[1].perAction)}。${lateCost[c.id]?note:outputDetail}`,
    `${c.id===71?'等效生命：常驻200%，中毒来源/反伤400%，不能当作全来源常驻。':`等效生命${hasShield?'（完整护盾）':''}：${capacityText(finite)}。`}${life.activeWindow}。${initiative.note}`,
    `等效生命${hasShield?'（护盾耗尽后）':''}：${capacityText(finite,false)}。${life.replenishment==='无补充渠道'?'':life.replenishment+'；'}${life.afterExpiry}。`,
    ...auxiliary.map(a=>a.key==='protection'&&care?care.reason:a.key==='protection'&&targetAvoidance[c.id]?.protection?targetAvoidance[c.id].protection:a.key==='protection'&&c.id===97?'P2首回合全体100%攻击盾、忧蓝500%，持续6回合且仅一次；P1受击30%概率净化，不当作稳定群疗。':a.reason),
  ]
  for(const [i,key] of ['burst','late'].entries()) reasons[i]=outputReasonOverrides[c.id]?.[key]?.({stages,equivalent})??reasons[i]
  const conditionReason=outputCalibration.special?(outputCalibration.conditionReason??'特殊条件取折中伤害。'):''
  const tagsForOutput=[...(outputCalibration.events4?['自伤／主动回复按4次事件。']:[]),...(outputCalibration.rounds?['回合成长按前两行动实际回合。']:[]),...(conditionReason?[conditionReason]:[])]
  reasons[0]='等效技能倍率（早期两行动平均）：单敌'+equivalent(outputCalibration.burstTotals[0]/2)+'、五敌总计'+equivalent(outputCalibration.burstTotals[1]/2)+'。'+tagsForOutput.join('')
  reasons[1]='等效技能倍率（成熟两行动平均）：单敌'+equivalent(outputCalibration.lateActions[0])+'、五敌总计'+equivalent(outputCalibration.lateActions[1])+'。'+(outputCalibration.events4?'自伤／主动回复成长取满层。':'')+(outputCalibration.rounds?'回合成长按成熟回合及到期状态。':'')+(outputCalibration.lateConditionReason??conditionReason)
  if(authored?.defenseCopy) [reasons[2],reasons[3]]=authored.defenseCopy
  if(calibration.sustainWindow){
    const w=calibration.sustainWindow,ref=calibration.sustainReference,after=calibration.afterExpiryReference
    reasons[3]=`等效生命（护盾耗尽后）：前${w.throughRound}回合物理${equivalent(ref.physical)}、魔法${equivalent(ref.magic)}；第${w.throughRound+1}回合后${equivalent(after.capacity)}。${w.reason}`
  }
  const axes=RATING_AXES.map((key,i)=>{
    const base=i<2?values[i]:i===2?defenseBase[0]:values[i]
    return {key,score:values[i],baseBand:base,adjustments:values[i]===base?[]:[{points:values[i]-base,reason:i===0?readiness.reason:i===2?initiative.note:note}],reason:cleanRatingCopy(key,reasons[i]),evidence,
      reviewBasis:i<2?reasons[i]+(outputCalibration.conditionReason?'；单敌/五敌三倍量尺择优；条件按上述状态计算后分档。':'；当前统一分档：单敌/五敌三倍量尺择优；关联条件联合计算后分档。'):i===2||i===3?`${reasons[i]}；${calibration.note}；容量参照与非容量机制分别审核，采用${calibration.version}统一量尺。`:auxiliaryReview?.[key]?.reviewBasis??(i<2?`${reasons[i]}；单敌/五敌按独立量尺取优势定位，不将五敌总量与单敌直接比较。`:`${reasons[i]}；防护持续、消耗与回复分别评审。`)}
  })
  return {...old,outputCalibration,...(care?{teamCare:care}:{}),sourceHash:hash,conditions:c.id===97?'S1同时降低其他友军吸血；最高专武攻击力+18%、防御力+5%已计入，暴击抗性+10%不折算为固定减伤。':old.conditions,rubricVersion:RATING_VERSION,reviewedAt:outputCalibration.reviewedAt??calibration.reviewedAt??auxiliaryReview?.reviewedAt??authored?.reviewedAt??(care?'2026-09-16':c.id===97?'2026-09-15':targetAvoidance[c.id]?'2026-09-09':'2026-09-08'),axes,output:{...old.output,...(c.id===97?{weapon}:{}),lifecycle:life,snapshots:stages.mature.snapshots,cycle:stages.mature.cycle,note,stages,readiness:readiness??null,ranges:rawRanges,role:outputRole,targeting,
    assumptions:'范围为已审核的有限条件样本，不是所有外部队伍的理论极值；开局按前两次自身行动，短计数/短回合另列条件爆发，均仅计直接伤害；后期按成熟循环，无依据的事件频率不换算回合。延迟伤害仅在完整持续期样本计入。',
    equivalentSkillUnit:'100% = 固定基准面板下无角色自增益的100%攻击普攻；含适用乘区，特殊伤害仅按最终伤害折合，不改变其原始伤害类型。',
    comparison:{groupBenchmark:3,burstAnchors,lateAnchors,lowerBands:floors,matureBands:bases,openingBand,quickBand,penalties}},
    survival:{...old.survival,...(targetAvoidance[c.id]?{targetAvoidance:targetAvoidance[c.id],effectiveSustain:life.replenishment+'；'+life.afterExpiry}:{}),panel:CHARACTER_RATING_PANEL,legacyStates:legacyFinite,calibration,initiative,shortTermProtection:life.activeWindow,states:finite,scoringScenario:'neutral',peakOrdinaryCapacity:peak,burstScore:defense[0],sustainScore:defense[1]}}
})
if(records.length!==142) throw new Error('Expected all 142 characters')
const baselineRecords=records.filter(r=>panelBaseline.records[r.id])
writeGeneratedFile(new URL('output-calibration.md',folder),outputCalibrationReport(baselineRecords))
writeGeneratedFile(new URL('panel-recalibration.md',folder),panelCalibrationReport(baselineRecords))
writeGeneratedFile(new URL('survival-calibration.md',folder),survivalCalibrationReport(baselineRecords))
const collection=(metadata,key,rows)=>JSON.stringify(metadata,null,2).slice(0,-2)+`,\n  "${key}": [\n`+rows.map(r=>'    '+JSON.stringify(r)).join(',\n')+'\n  ]\n}\n'
writeGeneratedFile(new URL('review.json',folder),collection({rubricVersion:RATING_VERSION,burstAnchors,lateAnchors},'records',records))
const inversions=[]
for(const key of ['burst','late','toughness','survival']) for(const a of records) for(const b of records) {
  const metric=r=>key==='late'?r.outputCalibration.normalized.late:key==='burst'?r.outputCalibration.normalized.burst:
      r.survival.calibration[key==='toughness'?'burstReference':'sustainReference'].capacity
  const av=metric(a),bv=metric(b),aa=a.axes.find(axis=>axis.key===key),ba=b.axes.find(axis=>axis.key===key)
  if(av>bv+1e-9 && aa.score<ba.score) inversions.push({axis:key,higherMultiplier:a.id,lowerMultiplier:b.id,
    values:[av,bv],scores:[aa.score,ba.score],reason:`${key==='toughness'||key==='survival'?aa.reviewBasis:aa.reason} 对照：${key==='toughness'||key==='survival'?ba.reviewBasis:ba.reason}`})
}
writeGeneratedFile(new URL('inversions.json',folder),collection({rubricVersion:RATING_VERSION,count:inversions.length},'pairs',inversions))
writeGeneratedFile(new URL('doc/character-ratings/reviews.txt',root),records.map(r=>[r.id,r.axes.map(a=>a.score).join(','),...r.axes.map(a=>a.reason),r.conditions,r.tags].join('|')).join('\n')+'\n')
writeGeneratedFile(new URL('changes.md',folder),'# 七维评分 v6\n\n旧维度不能逐项相减。保留旧六维，并列新七维；范围仅为已审核的有限样本。' + records.length + '名角色、973项评分。\n\n|角色|旧：单/群/生存/防护/辅助/干扰|新：爆发/后期/爆防/生存/防护/辅助/干扰|基础→后期 单敌每行动等效技能倍率|\n|---|---|---|---|\n'+records.map(r=>`|${r.id} ${r.name}|${previous.find(p=>p.id===r.id)?.axes.map(a=>a.score).join('/')??'新增，无旧评分'}|${r.axes.map(a=>a.score).join('/')}|${equivalent(r.output.stages.lower.snapshots[0].perAction)}→${equivalent(r.output.stages.mature.snapshots[0].perAction)}|`).join('\n')+'\n')
console.log(`Reviewed ${records.length} characters / ${records.length*RATING_AXES.length} axes`)
writeGeneratedFile(new URL('initiative-changes.md',folder),'# 行动防护速度修订\n\n仅调整爆发防御，爆发输出及其余维度不变。全池' + records.length + '名已检查；下表列出行动依赖项，含分数不变者。速度是同养成、无外援的编辑参照，不是实战先手保证。\n\n|角色|基础→有效开启速度|爆发防御原分→新分|开启条件与保底|\n|---|---|---|---|\n'+records.filter(r=>r.survival.initiative.gate).map(r=>{const a=r.survival.initiative;return `|${r.id} ${r.name}|${a.baseSpeed}→${Math.round(a.effectiveSpeed)}|${a.baseScore}→${a.score}|${a.note}|`}).join('\n')+'\n')

writeGeneratedFile(new URL('targeting-review.md',folder),'# 全角色输出目标结构审阅\n\n' + records.length + '名角色。按主动技能选敌、重复单位及条件分支判定；不按倍率大小、单群伤害比或评分判定。普通攻击不用于改变定位。条件分支列在技能依据中，不代表必定触发。此标签不衡量伤害强弱。\n\n|ID|角色|输出特点|技能分布|\n|---|---|---|---|\n'+records.map(r=>`|${r.id}|${r.name}|${r.output.role}|${r.output.targeting.detail}|`).join('\n')+'\n')
