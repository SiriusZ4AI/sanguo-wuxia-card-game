# STATUS

最后更新：2026-12-18（Muse）

## 当前批次
第一批（本地已完成，待仓库创建后推送并发布 Pages）

## 已完成
- 项目骨架：TypeScript + Vite，base=/sanguo-wuxia-card-game/，manifest（无 service worker）
- CI（构建+测试+sim）与 Pages 部署 workflow
- 第一批玩法：招募抽卡（SSR 3%/SR 17%/R 80%，50 抽 SSR 保底、10 抽 SR 保底，重复转碎片）、
  武将列表（28 名：魏蜀吴群+原创江湖侠客）、5 人布阵（前 2 后 3）、种子随机自动战斗（技能/暴击/治疗/前后排索敌）、
  前 3 章共 24 关推图、武将升级、GM 面板（?gm=1）、存档版本迁移与导出/导入存档码
- docs/BRIEF.md、docs/balance.md、tools/sim.ts、核心逻辑测试

## 进行中
- 等 Sirius 创建公开仓库 sanguo-wuxia-card-game（Muse 的 GitHub App 无建仓权限，2026-12-18 实测 403；
  试验仓库 Bridge-test 为私有，免费账号 Pages 不可用）
- 仓库就绪后：推送 main → 建第一批 Issues → 给 Dot 发第一封邮件（仓库地址+读 BRIEF+分给它的 Issues）→ 确认 Pages 上线

## 下一步（第一批发布后）
- Dot 队列（建仓后建成 Issues）：① 用 sim 校准第二批数值并写 config/shop.json 草案（商城/VIP/礼包限购）；
  ② 升星与缘分系统逻辑（src/core）+ 测试
- Muse：第二批 UI 与集成（升星/装备/缘分/商城/VIP/签到/体力扫荡），收 Sirius 第一批试玩反馈转 Issues
