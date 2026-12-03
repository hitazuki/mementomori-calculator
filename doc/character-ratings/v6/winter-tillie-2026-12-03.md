# ［冬晴候鸟］姬璃 · v6 评分

2026-12-03 核对角色 ID 158、技能及最高专武。按实际目标数计算，评分统一比较单敌倍率与五敌总倍率÷3，取较高值。采用最高专武与通用战斗规则。

|维度|分数|评分依据|
|---|---:|---|
|爆发输出|7|开局两行动平均，单敌 3773%，五敌合计 6257%。S2 伤害取留盾、无盾两端的中点。|
|后期输出|6|加攻和护盾到期后的可重复窗口，单敌 1815%，五敌合计 3471%。指定 PvE 第 5 回合补盾可形成额外强化窗口。|
|爆发防御|4|开局 127% 等效生命为容量 2 档，结合一次阈值屏障与首行动结束才可用的自损盾评 4 分。|
|持续生存|2|前 4 回合有加防和有限护盾；到期后约 102% 等效生命。双主动持续自损，屏障无补层，自身无回复。|
|团队防护|6|附近两名友军开局 +50% 防御 4 回合，首回合行动结束获得按全队自损结算的 4 回合盾。指定 PvE 第 5 回合再发一次。|
|进攻辅助|8|附近两名友军获得姬璃攻击力 50% 的来源加攻及 50% 命中率，持续 4 回合。S1 攻击前对至多五敌降低 25% 防御，持续 4 回合、冷却 4 回合。|
|行动干扰|0|技能效果无行动干扰。|

## 输出与护盾时序

S1 对至多 5 名敌人各造成 650% 魔法伤害，S2 随机单体 5 连击，定位为单群兼顾。两项主动均冷却 4 回合。姬璃自身的开局加攻以施加前攻击快照计算，专武攻击 +18% 进面板区，专武暴击 +10% 为评级，基础有效暴率采用公共 50%。

|两行动样本|单敌平均|五敌总计平均|
|---|---:|---:|
|早期，S2 无盾|2723%|5206%|
|早期，S2 保有冬晴飞鸟护盾|4824%|7308%|
|早期评分，取两端伤害中点|3773%|6257%|
|通用后期，原盾及开局增益到期|1815%|3471%|
|通用后期，S1 减防未生效|1599%|3058%|
|指定 PvE，第 5 回合后补盾且 S2 留盾，按 25% 减防|3216%|4872%|
|无穷之塔，早期 S1 降防 50% 且 S2 留盾|5576%|8447%|

第 1 回合 S1 攻击前累计两次 20% 当前生命自损。初始满血、期间无其他生命变化时自损共 36% 最大生命，首行动结束仅靠自身生成的盾为 14.4% 最大生命。到第二次行动 S2 攻击前累计四次自身事件；后两次发生在首盾生成后。盾强度取发盾时全队累计自损的 40%，上限为姬璃攻击的 300%，触发次数由模式决定，文案无累计重置说明。未知队友自损和来伤频率，留盾与无盾中点仅为评分样本。最高专武护盾覆盖自身与附近两名友军。

开局加防与一层屏障先于首轮行动生效，基础速度 3414，仅用于检查行动结束后才能获得的护盾。屏障可抵消一次达到最大生命 20% 的伤害。按 0% 初始增伤，首盾完整、满血参照的等效生命为 146%，全队自损封顶的完整盾上界为 388%。若首盾只由自身两次自损生成且仍在 64% 生命，当前生命加盾的容量约为 100%，实际来伤会继续改变此数。护盾耗尽、增益到期的容量单独记录。指定 PvE 的额外护盾也在第 5 回合行动结束后才发放。

## 远程数据

- 角色 MB 158，名称键 `[CharacterName158]`，称号键 `[CharacterSubName158]`。主动 MB 158001、158002，被动 MB 158003、158004。已核对全部技能等级。 [CharacterMB](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/CharacterMB.json) · [ActiveSkillMB](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/ActiveSkillMB.json) · [PassiveSkillMB](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/PassiveSkillMB.json)
- 专武装备 MB 1580930180 等，名称键 `[EquipmentName1047]`，IconId 1047。三档技改描述记录 125，键 `[EquipmentExclusiveSkill158Description1]` 至 `[EquipmentExclusiveSkill158Description3]`。最高专武被动记录 750，攻击 +18%、防御 +5%、暴击评级 +10%。 [EquipmentMB](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/EquipmentMB.json) · [技改 MB](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/EquipmentExclusiveSkillDescriptionMB.json) · [专武被动 MB](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/EquipmentExclusiveEffectMB.json)
- 同一批键已核对五语言；角色资源按角色 ID 158 对应 `CHR_000158`，远端 PNG 已目视确认，并与远端分支同步后的本地文件哈希一致。 [简中](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/TextResourceZhCnMB.json) · [繁中](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/TextResourceZhTwMB.json) · [英语](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/TextResourceEnUsMB.json) · [日语](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/TextResourceJaJpMB.json) · [韩语](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/TextResourceKoKrMB.json) · [角色原始图标](https://list.moonheart.dev/p/public/mmtm/AddressableConvertAssets/CharacterIcon/CHR_000158/CHR_000158_00_m.png)
