# 装备升级收益分析

## 角色和战斗基准

- 默认使用科迪 LR+5 的 Lv500 裸装估算。调整角色等级会重算四维、生命和物魔防御，普通防御取所选角色的初始值（科迪为 7）。自定义面板填写扣除被测装备后的最大生命与三防，保留其他装备、符石、秘仪等贡献。
- 预设以 `CharacterPotentialMB.TotalBaseParameter` 取得整数等级潜力基数。计算 `潜力基数 × m + b` 后，按 `CharacterMB.BaseParameterCoefficient / BaseParameterGrossCoefficient` 分配并逐项向下取整。系数来自 `CharacterPotentialCoefficientMB` 的初始 SR、当前 LR+5 行（Id 815，稀有度 16384）。基础生命为耐力 ×10，物防为力量，魔防为魔力。 [等级潜力基数](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/CharacterPotentialMB.json) [稀有度系数](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/CharacterPotentialCoefficientMB.json)
- 用公开的角色图鉴面板核对同一公式的 LR、Lv240 结果。物防 631,721、魔防 554,510、生命 4,843,190、普通防御 7。科迪 `InitialBattleParameter.HP` 为 −2，直接加到上述已取整生命会得到 4,843,188。预设按已匹配口径使用耐力 ×10。LR+5 高等级裸装个位数与游戏未进一步核对。 [图鉴面板实测与派生关系](https://note.com/wazu_019/n/n5fe5ef49ba1c) [LR Lv240 面板记录](https://dark.namu.moe/w/%EC%BD%9C%EB%94%94(%EB%A9%94%EB%A9%98%ED%86%A0%20%EB%AA%A8%EB%A6%AC)#s-2)
- 场外耐力和场外生命的默认值均为 0%。耐力先乘耐力倍率，再按 ×10 派生生命，最后乘生命倍率。装备耐力派生的暴击抗性使用加成后的耐力 ×0.5。预设的基础生命也使用两项倍率。自定义面板中的生命已包含场外加成，倍率只作用于被测装备增量。
- 受击类型统一用于所有方案。防御路始终使用普通防御，物魔路按所选类型使用物防或魔防，并沿用攻防等级和穿透定数。每条三防方案保留原有场外和场内设置，作用于该部位基础属性对应的三防项，其他派生防御使用默认倍率 1。对应防御项的公式为 `(基准 + 装备增量 × 场外倍率) × max(0, 1 + 场内加成)`。默认场外防御 1%，物防和魔防 0%，来自常驻角色 LR+5 秘仪核对（双子座的庇翼 CollectionId=3，百分比 Value=100）。场内默认 0%，用户可以填写负值。

## 装备和打磨

- 五个套装（EquipmentSetId 10–14）各自沿真实进阶链计算，装备等级与强化等级同步且受角色等级上限约束。武器、饰品、手、头、身体、足独立成档。普通武器限定 Category=2，三职业的基础属性、四维总点数、等级链及碎片成本逐项验证后合并。
- 装备基础效果使用 `BattleParameterChangeInfo.Value × EquipmentReinforcementParameterMB.ReinforcementCoefficient`，四维使用 `AdditionalParameterTotal` 和打磨比例分配，尾数按小数余量从大到小分配以保持整数点数总和。打磨模拟允许单项分配 0%～60%，四项合计 100%，同一方案的每档使用相同配分。
- 装备的基础效果与四维贡献分别开关。力量派生物防、命中。魔力派生魔防、弱化效果命中。战技派生闪避、暴击。耐力派生生命、暴击抗性。武器基础效果提供攻击，饰品基础效果提供弱化效果抗性。额外属性以评级点数展示。套装、神装和战斗技能效果按固定基准处理。 [官方潜在能力与战斗属性](https://mementomori.zendesk.com/hc/en-us/articles/44196520217881-About-Potential-Battle-Stats)

## 收益与成本

- 等效生命 = 最大生命 ÷ 综合伤害通过率。累计提升以扣除被测装备后的面板为基准，相邻提升比较两个真实档位；承伤降低只比较两档伤害通过率。闪避、暴击、弱化相关属性以评级展示。
- 碎片效率 = 相邻等效生命提升百分点 ÷ 本档进阶碎片数。首次装备不计效率。碎片从 `EquipmentMB.EquipmentEvolutionId` 关联 `EquipmentEvolutionMB`，按实际前后档匹配。强化材料另列，使用武器或其他部位各自的消耗表。缺少碎片成本的档位显示空值并断开效率曲线。
- 悬浮曲线对比同收益档位，≈ 表示插值结果，同时列出首个达到该收益的真实档位。图表保留用户设置的缩放区间。
- 装备等级数值对照提供单件装备的绝对等效生命。五套装备使用升级收益页的共用面板、同一种受击类型及默认场内外防御设置。装备按满强化和四维各 25% 计算，档位受角色等级限制。原始装备指标仍覆盖完整等级区间。

## 角色选择与数据复现

- 装备分析三页的角色预设共享角色、稀有度和等级，默认科迪 LR+5。角色列表加载现有图鉴五语言索引及缩略头像，并支持属性筛选。角色参数由 `CharacterMB`、`CharacterPotentialCoefficientMB` 和秘仪 Rank 数据生成，稀有度选择覆盖标准初始 N、R、SR 的进化范围，以及 SR 在已收录秘仪贡献下的上限。初始 R 的额外进化解锁另计。角色等级保留为模拟条件，用于对照同等级下的不同稀有度。
- `equipmentCharacters.json` 保存每个角色的系数与基础属性修正，复用整数等级潜力表。四维按 Master 的总权重计算。攻击力使用职业对应的力量、战技或魔力，计入初始攻击值。最大生命沿用耐力 ×10 的裸装估算口径。专武按 `EquipmentExclusiveEffectMB.CharacterId` 关联装备记录，并对相同基础曲线去重。
- 运行 `node scripts/generate_equipment_characters.mjs <master-directory> [equipment-master-directory] [--check]` 更新角色面板数据。第二个目录可用于显式提供装备快照。本次角色数据于 2026-12-04 从远程 Master 核对，装备完整远程文件读取超时后保留本地装备快照中能准确关联的专武。图鉴名称、头像和属性沿用既有资料。 [角色 Master](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/CharacterMB.json) [成长系数](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/CharacterPotentialCoefficientMB.json) [秘仪](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/CharacterCollectionMB.json) [秘仪等级](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/CharacterCollectionLevelMB.json) [专武归属](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/EquipmentExclusiveEffectMB.json)

运行 `node scripts/generate_equipment_upgrade.mjs <master-directory>` 生成 `src/constants/equipmentUpgrade.json`。附加 `--check` 可验证快照。运行、构建和测试使用提交的精简数据。

## 换装对比

- 升级收益与换装对比共用角色预设、角色等级、敌方等级与贯通、场外耐力及生命加成。自定义面板分别保存。升级收益需要扣除被测单件，换装对比需要加回左右两套装备前的基础面板，并填写主属性、基础攻击力、基础耐力。最大生命输入包含基础耐力已经产生的生命。
- 左右各自计算六个部位。强化等级只乘装备基础属性，打磨按装备等级的四维总点数整数分配。套装按 `EquipmentSetId` 计数，自动应用达到门槛的 2、4、6 件效果。防御贯通为固定值，其他套装条目按对应属性的百分比加成计算。
- 攻击力按基础攻击、武器攻击和打磨主属性求和后应用套装攻击加成。暴击按 `(基础暴击 + 装备战技 ÷ 2) × 套装暴击倍率` 计算，科迪预设的基础暴击为角色战技的一半。耐力的场外百分比和套装百分比相加，再派生生命与暴击抗性。物理和魔法等效生命分别套用双路伤害通过率。专武被动、神装、符石和战斗技能未纳入自动计算。
- 远程核对（2026-12-04）覆盖套装 Master Id 10–14 及科迪专武 Lv470 的 EquipmentMB Id 2547。该条记录为 `[EquipmentName285]`、IconId 290、装备套装 14、基础攻击 543,734、四维总值 681,178。页面使用通用专武开关和已核对的角色名。本次未增加装备名称翻译或图标。 [套装效果](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/EquipmentSetMB.json) [装备 Master 镜像](https://cdn.jsdelivr.net/gh/moonheart/mementomori-masterbook@master/Master/EquipmentMB.json)

科迪名称于 2026-11-22 核对远程 CharacterMB Id 27 和五语言名称键 `[CharacterName27]`。科迪（简繁）、Cordie、コルディ、콜디。本次预设使用纯文字。 [CharacterMB](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/CharacterMB.json) [简中](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/TextResourceZhCnMB.json) [繁中](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/TextResourceZhTwMB.json) [英语](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/TextResourceEnUsMB.json) [日语](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/TextResourceJaJpMB.json) [韩语](https://cdn.jsdelivr.net/gh/moonheart/mementomori-masterbook@master/Master/TextResourceKoKrMB.json)
