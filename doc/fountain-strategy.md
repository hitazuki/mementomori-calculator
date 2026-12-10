# 祈愿之泉固定概率模型

## 计算口径

8 级公告板的常规单人任务格使用 SSR 90%、UR 8%、LR 2%。每档的钻石、符石、金币、潜能宝珠和 R 心片各占该档的 20%。单格纯钻石期望为 18% × 60 + 1.6% × 100 + 0.4% × 150 = 13 钻，与旧版工具的固定期望一致。这组比例用于校准计算器，公开主数据只提供抽选表编号。社区实测比例 92% / 7% / 2% 是另一组口径。

- [旧版固定期望与 20 钻刷新费](https://github.com/moonheart/mementomori-helper/blob/master/MementoMori/Funcs/BountyQuest.cs)
- [社区稀有度与常规任务奖励表](https://wikiwiki.jp/mememori/%E7%A5%88%E3%82%8A%E3%81%AE%E6%B3%89)
- [常规任务奖励的第二来源](https://gamerch.com/mementomori/535698)
- [游戏官方玩法说明](https://mementomori.zendesk.com/hc/en-us/articles/44106757721369-About-Fountain-of-Prayers)

初始任务与付费刷新按相同的独立分布建模。每轮先派遣保留任务，再用 20 钻刷新剩余任务。日均产量假设选中的常规任务都有可派遣角色。翻倍开关按活动场景将奖励翻倍。

金币数量取用户提供的派遣统计截图中各稀有度的金币累计量除以出现次数。SSR 为 183,431,880 ÷ 197，UR 为 20,349,600 ÷ 17，LR 为 5,916,000 ÷ 4。截图只用于确定金币数量，概率沿用上述固定模型。页面用百万金币展示产量与输入估值，内部按原始金币数量计算。旧版每小时估值按固定稀有度权重换算至每百万金币，使普通日单格的金币折算期望近似保持原值。

两轮前瞻针对每次决策计算两轮的价值，执行后可以基于新盘面继续决策。完整动态规划允许无限刷新，在每个格数下解出继续刷或停止的期望。评估策略的实际产量时，同格数重刷作为自循环，刷新次数和奖励都以条件期望求解。

每日刷新上限留空表示不限，填 0 表示直接派遣。设置正整数上限时，无限 DP 截断沿用无上限决策至次数耗尽，有限 DP 在每个盘面按剩余刷新次数选择动作，两边按相同上限统计实际期望收益。盘面工具可单独调整剩余次数。截断策略即使建议刷新，也可能在预算内产生负的期望增值。

## 远程主数据核对

2026-12-11 核对。远程分支当次查询指向 [masterbook 4a26fb9](https://github.com/moonheart/mementomori-masterbook/tree/4a26fb9ae687e90f5552f6bac2808f90e5124ad9/Master)。

- [BoardRankMB](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/BoardRankMB.json) 的 ID 8 指向抽选表 8，稀有度范围为 SSR 至 LR。
- [BountyQuestEventMB](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/BountyQuestEventMB.json) 的 ID 49、50 包含常规单人任务类型与下表六种奖励，倍率字段为 100。
- 栏目名称键为 `[CommonHeaderBountyQuestLabel]`，对应界面文本，无实体图标。

| 页面奖励 | MB 与记录 ID | 显示文本键 | IconId |
| --- | --- | --- | --- |
| 钻石 | [ItemMB](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/ItemMB.json) 1 | `[ItemDisplayName1]` | 9 |
| 金币 | ItemMB 5 | `[ItemDisplayName5]` | 10 |
| 潜能宝珠 | ItemMB 11 | `[ItemDisplayName11]` | 16 |
| 未鉴定符石Lv4 | [TreasureChestMB](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/TreasureChestMB.json) 7 | `[TreasureChestName7]` | 58 |
| 未鉴定符石Lv5 | TreasureChestMB 8 | `[TreasureChestName8]` | 58 |
| 魔女的心片(R) | TreasureChestMB 27 | `[TreasureChestName27]` | 70 |

在 [简体中文](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/TextResourceZhCnMB.json)、[繁体中文](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/TextResourceZhTwMB.json)、[英语](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/TextResourceEnUsMB.json)、[日语](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/TextResourceJaJpMB.json) 和 [韩语](https://raw.githubusercontent.com/moonheart/mementomori-masterbook/master/Master/TextResourceKoKrMB.json) 的文本表查询上述键。根据 IconId 获取了原始 [钻石](https://list.moonheart.dev/p/public/mmtm/AddressableConvertAssets/Icon/Item/Item_0009.png)、[金币](https://list.moonheart.dev/p/public/mmtm/AddressableConvertAssets/Icon/Item/Item_0010.png)、[潜能宝珠](https://list.moonheart.dev/p/public/mmtm/AddressableConvertAssets/Icon/Item/Item_0016.png)、[符石](https://list.moonheart.dev/p/public/mmtm/AddressableConvertAssets/Icon/Item/Item_0058.png) 和 [心片](https://list.moonheart.dev/p/public/mmtm/AddressableConvertAssets/Icon/Item/Item_0070.png) PNG，并目视核对。页面沿用仓库中的对应图标。2026-12-11 对照远程 PNG 核对，五张已提交图标与原始文件逐字节一致。
