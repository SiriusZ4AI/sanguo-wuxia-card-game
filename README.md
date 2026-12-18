# 三国江湖

三国 + 武侠数值卡牌手游（个人自玩，模拟氪金，纯静态网页，存档在 localStorage）。

- 项目依据：[docs/BRIEF.md](docs/BRIEF.md)
- 当前进度：[docs/STATUS.md](docs/STATUS.md)
- 数值节奏：[docs/balance.md](docs/balance.md)

## 本地运行
```sh
npm install
npm run dev      # 开发
npm test         # 核心逻辑测试
npm run sim      # 数值模拟（不充值 vs 每天买满限购）
npm run build    # 构建到 dist/
```

## 约定
- 数值全在 `config/*.json`；战斗/养成逻辑在 `src/core/`（不依赖浏览器，种子随机可复现）
- 立绘预留位：把图片放 `public/assets/portraits/<武将id>.png`，存在即显示，不存在用 CSS 生成卡面
- GM 面板：网址加 `?gm=1`
- 推送 main 后 GitHub Actions 自动构建并发布到 GitHub Pages
