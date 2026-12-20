# #47 主线三星与章节宝箱

- 通关得一星，无人倒下与回合达标各一星，两个条件独立；按单场最高星记录，不累计不同场次的条件。回合上限含当回合，可在配置按章或单关覆盖。扫荡、精英、试炼塔不参与。
- v13 → v14：原主线通关补一星，不猜测历史战斗表现、不自动发奖。原奖励、难度及其他进度不变。
- 每章 8/16/24 星的档位独立可领，不要求先领前一档。单章全满上限：40 元宝、1 招募券、5 自选碎片、6 神兵碎片；六章合计 240/6/30/36，均为一次性。数值只在 `config/stage-stars.json`。
- UI 接口：`getStageStars(save, stageId)` / `stageStarRoundLimit(stageId)`；`chapterStarProgress(save, chapter)` 返回 `stars/maxStars/chests`，每档有 `claimed/claimable/reward`；`claimChapterStarChest(save, chapter, tierId)` 成功返回奖励（调用方随后存档并渲染），重复或不足返回 null。主线胜利已从真实战斗结算接入 `recordStageStars`，UI 不要二次调用。
- 展示建议：没拿三星的战报直接给出缺的是「有人倒下」还是「超过 N 回合」，章节列表显示距下一箱还差几星。只把可领标成红点，不把补星做成日常任务。

## 经济验证
同种子 200 人/组 × 28 天，`node --import tsx tools/sim.ts --paired-economy` 对比加 `--with-stage-stars`（达标立即领，不额外回刷）。买满第六章中位 16 天、完成率 55% 均不变；零氪第一章 1 天，第三章 10→9 天，第四章仍 11 天/73%，第六章仍 9%。是经济回归，不是补星难度或留存结论。
