# 小星星学习岛 · L1 实证验收清单（Verification Checklist）

> 原则：**无实证，不合入（No Empirical Evidence, No Merge）。**
> 每次产品改版（尤其是 UI / 交互 / 吸引力升级），执行者必须完成以下 4 项验收并把结果附在交付报告中，CMO 审核通过后才允许 `git push` 上线。

## 1. 自动化硬门禁（必跑且全绿）
```bash
npm run verify
```
- [ ] `typecheck`（TypeScript 0 报错）
- [ ] `lint`（ESLint 0 报错）
- [ ] `test`（Vitest 护栏与经济模型单测全通过）
- [ ] `build`（Vite 生产构建成功）

## 2. 红线 Diff 自检
```bash
git diff --stat
```
- [ ] 未改动 `src/pages/MathPage.tsx` 与 `src/pages/ReadingPage.tsx` 的闸门逻辑
- [ ] 未改动 `public/sw.js` 版本号清理逻辑
- [ ] 未引入第三方追踪/埋点/广告脚本

## 3. 浏览器实证（改动前 vs 改动后）
- [ ] 启动本地服务 `npm run dev`，在真实浏览器（或 headless 浏览器）走通本次改动的完整用户路径
- [ ] 截取 **改动前 vs 改动后** 关键界面截图（桌面端 + 手机/平板竖屏视口）
- [ ] 检查浏览器 Console 无新增红色报错（Error）

## 4. 交付报告模板
```markdown
### 本次改版实证摘要
- 改动目标：
- `npm run verify` 结果：PASS（附通过测试数）
- 涉及文件：
- 改动前 / 改动后截图路径：
- 已知边界或需创始人体验确认的点：
```
