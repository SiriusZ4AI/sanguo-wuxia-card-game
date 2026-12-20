# 武将好感度（#77）

好感度先提供武将故事，再给极小的生存加成。没有专属付费礼物、随机抽礼、换货币、每日任务或红点。好感随武将本人，不能重置、相互转移，亦不影响品质、图鉴、缘分/合击、技能倍率或招募概率。

## 赠礼与归属

- 主线通 3-8 后，本地每天首次**胜利或扫荡成功**的材料副本附送一份礼物，四本共享一个额度，不与 VIP、难度、连胜、多次扫荡叠加。前置失败不扣礼物额度，没打不补发。礼物可囤，不限当日使用。没有额外体力费，也不改变原材料/铜钱到账。
- 照夜金山 → 行旅茶（蜀偏好），演武场 → 砺刃石（魏偏好），拓影谷 → 江灯笺（吴偏好），铁雨坞 → 旧谱签（群偏好）。常礼 8 XP，一类偏好 12 XP（1.5 倍）。阵营只作可预期分型，不用付费/稀有度区分。任何武将、任何礼物皆可赠，不为偏好强制多刷。
- 每个存档每天最多送 2 份（玩家可隔天集中送），全武将共用。优先用旧库存时仍逐份确认，同一点击只成功一次；已满级不吃礼。以当地日历换日，礼物与日账操作共用单调日期，回拨时禁止发礼和赠礼，回到原日期恢复。
- v26→v27 新增 `affinity:{date,earned,used,bag}` 和可选 `OwnedHero.affinityXp`；旧档空袋和 0 XP，不改材料次数或已通层，旧档首个合格结算才出礼。导入/导出保留包和当前日账。预设仍只存武将 ID，换将保留双方各自 XP，图鉴只看原三个维度。

|级别|累计 XP|生命/防御|剧情键|
|---|---:|---:|---|
|0 初识|0|—|—|
|1 相谈|24|—|`meet`|
|2 相知|72|+0.20% / —|—|
|3 相托|144|+0.40% / +0.20%|`trust`|
|4 同心|240|+0.60% / +0.40%|—|
|5 知己|360|+0.80% / +0.60%|`promise`|

前一段故事是 2 份偏好或 3 份普通；从空袋一直只培养一人，理想最大级也需 30 个有掉落日（普通需 45），无按期奖励或错过成本。属性在星级/装备/命格之后相乘一次；随后走原突破/神兵/图鉴/缘分逻辑，面板四维原处取整。敌军、AI 预设与历练模拟客将没有好感 XP；只有真实拥有上阵武将生效。已开的历练仍使用快照，赠礼不改进行中的战斗。

## Muse UI 接法

1. `dungeonState(save,now).dungeons[i].giftOffer` 只读预览当日可能掉落，不代表已发；`challengeDungeon` 成功返回 `gift`（`id/label/amount`）或 `null`，与原奖励同一次换存档，失败/败局不提示掉落。各本显示本品种，但明示今日全材料本只可获一份。
2. `affinityStatus(save,heroId,now)` 返回解锁及回拨、是否拥有、`xp/level/title/next{xp,remaining,name}`（字段名 `xp`，满级为 `null`）、`used/dailyLimit`、`bonuses`、`gifts[].{id,label,count,preferred,xp,dungeonId}`。 `stories[]` 给每个武将稳定 ID（如 `zhangfei:affinity:meet`）、`key/level/unlocked`，只读、可反复查看、不加领奖；对未写文案的条目标注待补，不显示空白弹窗。无红点。
3. `giveAffinityGift(save,{heroId,giftId,expectedDate,expectedUsed},now)` 传卡片渲染时的 `date/used`。成功后一次替换持久化，反馈 `xpGained/previousLevel/level`，字段分别为实际到账、前后等级；可在自然升级时展示解锁剧情，不自动打开。失败不改档：`clock` 日期回拨、`locked` 未过 3-8、`stale` 换日或请求已结算、`unowned` 无此已拥有武将、`unknown_gift` 礼物无效、`daily_limit` 已送满、`maxed` 已满、`no_gift` 没库存。刷新不重试。
4. 武将详情当前及 LV+1 的 `statsAt` 第六参传 `owned.affinityXp`；`powerOf` 和战斗已走同一基础属性，别二次叠加。换将预览新增 `retainedAffinityXp.from/to`；保留原武将，可与命格一起提示。验收建议：副本成败、跨本共享、偏好两次后开剧情、重复快点只扣一次、切预设/换将与刷新保持不变。

## 28 天同种子

每组 200 人 ×28 天，叠战令/七日/会试/储备/神秘商店/洗练/角色命格/周竞技/累消。三组：不赠礼、正常材料结算第一本出礼并给固定前排一人、解锁即满级压力。模型材料循环先走演武场，样本目标未选到魏，全部按普通礼 8 XP（不代表玩家不能主动选偏好）。强度上限在过 3-8 当场给所有已拥有武将满 XP。正常模型沿用原材料本快捷结算假设，不额外耗体力、不模拟单局失败；并非玩家留存预测。

```sh
export TZ=Asia/Tokyo
for mode in --affinity-baseline --with-affinity --affinity-ceiling; do
  node --import tsx tools/sim.ts --with-mystery-shop --with-battle-pass \
    --with-seven-day --with-stage-stars --paired-economy --with-wallet-overflow \
    --with-weekend-dungeon --with-refinement --talent=role \
    --with-arena-season --with-spending "$mode"
done
```

|组别|三种方案第 1 章|第 3 章|第 6 章|常态礼物与剧情|
|---|---|---|---|---|
|零氪|1 天 / 100%|10 天|>28 天 / 10%|3,873 礼，200/200 首剧情，199/200 获属性，0 满级|
|模拟买满|1 天 / 100%|4 天|14 天 / 56%|4,679 礼，200/200 首剧情与微属性，0 满级|
