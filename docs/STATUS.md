# STATUS

最后更新：2026-12-18（Muse）

## 当前批次
第一批（代码已推 main，待 workflow 落地后发布 Pages）

## 已完成
- 项目骨架：TypeScript + Vite，base=/sanguo-wuxia-card-game/，manifest（无 service worker）
- CI（构建+测试+sim）与 Pages 部署 workflow
- 第一批玩法：招募抽卡（SSR 3%/SR 17%/R 80%，50 抽 SSR 保底、10 抽 SR 保底，重复转碎片）、
  武将列表（28 名：魏蜀吴群+原创江湖侠客）、5 人布阵（前 2 后 3）、种子随机自动战斗（技能/暴击/治疗/前后排索敌）、
  前 3 章共 24 关推图、武将升级、GM 面板（?gm=1）、存档版本迁移与导出/导入存档码
- docs/BRIEF.md、docs/balance.md、tools/sim.ts、核心逻辑测试

## 进行中
- 仓库 SiriusZ4AI/sanguo-wuxia-card-game（公开）已建，第一批 28 个文件已推 main（37ba656）。
- 阻塞：Muse 的 GitHub App 无 workflows 权限，.github/workflows/* 写入 403（实测）。已建 Issue #1 请 Dot 提交两个 workflow 文件（全文在 Issue 里）。
- Sirius 2026-12-18 授权：Muse 在本仓库内全权操作，尽量减少让他批准（系统审批卡仍可能弹出，非 Muse 可控）。
- Issues：#1 [Dot][P0] workflow；#2 [Dot] 第二批商城配置与 sim 校准；#3 [Dot] 升星与缘分逻辑。
- Pages 上线还差：workflow 落地 + Sirius 在 Settings > Pages 把 Source 选为 GitHub Actions。

## 下一步（第一批发布后）
- Dot 队列：Issue #1（P0 workflow）→ #2（商城配置/sim）→ #3（升星/缘分逻辑）
- Muse：第二批 UI 与集成（升星/装备/缘分/商城/VIP/签到/体力扫荡），收 Sirius 第一批试玩反馈转 Issues
