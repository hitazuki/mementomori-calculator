# ［冬晴候鸟］姬璃 · 讨伐接入

采用现有机制组合。角色 158，业红法师，基础速度 3414，角色 Lv240、EX3。S1/S2 冷却均为 4，普攻走魔法路径。沿用现有邻位、来源攻击、状态类别、木桩命中和自损事件口径。

## 日志证据

这场是无穷之塔（`BattleType=8`），姬璃的 `ExclusiveEquipmentRarityFlags=0`，站位 5，`Guid=41`。第 1 回合退场，此后没有姬璃的 S2 或第 5 回合发盾记录。 [战报](https://mentemori.icu/battle_log.html?token=2bdd0568584d4cc2809591e3266b84f6) · [战报 JSON](https://static.mentemori.icu/battle-logs/2bdd0568584d4cc2809591e3266b84f6.json) · [战斗模式枚举](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/451c2b4964d9b2e744ef0a188f99d188cd58c4d6/MementoMoriData.UI/Common/Enums/BattleType.cs)

- 第 1 回合开始，`AttackUnitGuid=GranterGuid=41`，目标为 41 和 31。两人从 `15800330101` 各获得 4,965,773 攻击，等于姬璃 `DefaultBattleParameter.AttackPower=9,931,546` 的 50%。组队前攻击为 7,945,237。命中与防御独立合为 `15800320101`，两个 EffectGroup 都是 `SkillCategory=4`、`EffectTurn=4`。
- 第 1 回合 S1 的两次自损均为 `41→41`，依次损失 22,546,262 和 18,037,010。塔档降防 `15800120204` 在攻击前施加，类别 3、持续 4。讨伐按 Master 使用 25% 普通档 `15800120202`。
- 同回合 `ActionEndSubSkillResults` 显示 41 自身与 31 均收到 `15800400101`，类别 4、持续 4，盾量 16,233,308，等于累计自损的 40% 取整。之后先有敌方 30 消耗 41 的单层屏障 `15800430201`，再由敌方 20 打破自盾。后续同组盾虽记录 `GranterGuid=41`，但攻击/施加者属于敌方 40 的行动，因此不能认作姬璃再次发盾。

## 结算约定

- P1 两组友方状态各占 4 次目标行动，均不增加可解除 Buff 数。来源攻击采用已有符号项，受益者分别读取姬璃的 50% 来源攻击。
- S1/S2 各在伤害前广播两次自损，保留队友联动。S1 降防只施加给本次选中的目标，五敌逐目标保存。S2 查询自身对应的护盾状态后取 880% 或 440%，五次独立随机命中。
- P2 只在第 1 回合姬璃自身行动结束发一次盾，EX2 后覆盖自身和最多两名邻位。持续 4 次受益者行动。无冷却干预时，第 2 回合 S2 有盾，姬璃在第 5 回合行动结束时盾到期，第 6 回合 S2 无盾。数值护盾、破盾和敌方行动沿用木桩边界。

## 来源核对

2026-12-03。角色名和称号键为 `[CharacterName158]`、`[CharacterSubName158]`。技能记录 158001–158004，EX 技改记录 125，三档描述键为 `[EquipmentExclusiveSkill158Description1]` 至 `[EquipmentExclusiveSkill158Description3]`。技能图标用 EffectGroup MB 的 IconId 158001、158003、158004，S2 使用原技能资源 ID 158002。角色原始立绘和技能图标已随 Master 资源同步入库。 [角色 MB](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/CharacterMB.json) · [主动 MB](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/ActiveSkillMB.json) · [被动 MB](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/PassiveSkillMB.json) · [状态 MB](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/EffectGroupMB.json) · [专武技改 MB](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/EquipmentExclusiveSkillDescriptionMB.json)

原始技能文案与专名来自同键五语 Master。 [简中](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/TextResourceZhCnMB.json) · [繁中](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/TextResourceZhTwMB.json) · [英语](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/TextResourceEnUsMB.json) · [日语](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/TextResourceJaJpMB.json) · [韩语](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/TextResourceKoKrMB.json)

原始技能资源。 [S1](https://list.moonheart.dev/p/public/mmtm/AddressableConvertAssets/Icon/Skill/CSK_000158001.png) · [S2](https://list.moonheart.dev/p/public/mmtm/AddressableConvertAssets/Icon/Skill/CSK_000158002.png) · [P1](https://list.moonheart.dev/p/public/mmtm/AddressableConvertAssets/Icon/Skill/CSK_000158003.png) · [P2](https://list.moonheart.dev/p/public/mmtm/AddressableConvertAssets/Icon/Skill/CSK_000158004.png)
