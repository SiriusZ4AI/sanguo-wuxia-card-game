# STATUS

最后更新：2026-12-18（Muse）

## 当前批次
第二批进行中。第一批已发布 GitHub Pages：https://siriusz4ai.github.io/sanguo-wuxia-card-game/
Sirius 2026-12-18 指令：立绘与整体动效做出来之前不用再找他试玩，一直做下去；Muse 额度到 80% 时提醒他（当时约 15%，12/23 重置）。

## 已完成
- 项目骨架：TypeScript + Vite，base=/sanguo-wuxia-card-game/，manifest（无 service worker）
- CI（构建+测试+sim）与 Pages 部署 workflow：Dot 经 PR #4 原样提交（与 Issue #1 全文逐字节一致），CI 绿，Muse 已合并（8f6cf0a），Issue #1 已关闭，Pages 已部署上线。
- 第一批玩法：招募抽卡（SSR 3%/SR 17%/R 80%，50 抽 SSR 保底、10 抽 SR 保底，重复转碎片）、
  武将列表（28 名：魏蜀吴群+原创江湖侠客）、5 人布阵（前 2 后 3）、种子随机自动战斗（技能/暴击/治疗/前后排索敌）、
  前 3 章共 24 关推图、武将升级、GM 面板（?gm=1）、存档版本迁移与导出/导入存档码
- docs/BRIEF.md、docs/balance.md、tools/sim.ts、核心逻辑测试

## 进行中
- 仓库 SiriusZ4AI/sanguo-wuxia-card-game（公开），Pages Source 为 GitHub Actions，push main 自动部署。
- Sirius 2026-12-18 授权：Muse 在本仓库内全权操作，尽量减少让他批准（系统审批卡仍可能弹出，非 Muse 可控）。
- Issues：#2 [Dot] 商城配置/sim；#3 [Dot] 升星/缘分逻辑；#5 [Muse] 立绘与整体动效；#6 [Muse] 第二批 UI 集成。
- 已知缺口（第二批）：无体力、无商城/VIP、无升星/装备/缘分/签到。

## Issue #3 交付
- 升星、阵容缘分和 v1 → v2 存档迁移已实现；`starUp`、`bondProgress`、`playerFormation` 供 #6 接入，五子良将待补成员。

## 下一步
- Dot 队列：Issue #2（商城配置/sim）→ #3（升星/缘分逻辑），已邮件通知不等试玩直接推进
- Muse：#5 立绘/动效第一版完成（SVG 生成立绘、战斗飘字/技能横幅/受击抖动、抽卡翻牌、SSR 金光）；下一步 #6 第二批 UI，等 Dot #2/#3 合并后集成
- Muse：第二批 UI 与集成（升星/装备/缘分/商城/VIP/签到/体力扫荡），收 Sirius 第一批试玩反馈转 Issues
