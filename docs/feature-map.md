# 小星星学习岛 · Feature Map（L1/L2 工程验证地图）

> 借鉴 Lauren Tan (`@poteto`) `pstack` 实证验证方法论。所有产品改版与自动化测试以本文件为唯一基准。

## 一、不可触碰红线（已由 `src/__tests__/guardrails.test.ts` 自动化锁死）

| 红线项 | 所在文件 | 保护内容 |
| --- | --- | --- |
| 数学两道闸门 | `src/pages/MathPage.tsx` | `read → gate → answer` 三段闸门（逐句读题 → 先算哪步 → 选答案）不可绕过 |
| 阅读逐句点读闸门 | `src/pages/ReadingPage.tsx` | 不点全每一句，就不开放「开始答题」 |
| Service Worker 版本与相对路径 | `public/sw.js` | `star-island-v*` 命名、相对路径 `./`、旧缓存清理与 `skipWaiting` / `clients.claim` |
| 20 分钟护眼弹窗 | `src/App.tsx` | 孩子端连续活跃 `20 * 60` 秒触发 `eyeCareModal` |
| 星星经济与防刷上限 | `src/lib/economy.ts` / `src/lib/sideIncome.ts` | 周总上限 665⭐、学习日额 70⭐/周额 420⭐、同题重做半价/0星、单科递减 |
| 儿童隐私合规（COPPA / 未成年人保护） | 全仓库 | 严禁接入任何第三方广告或用户行为追踪 SDK |

---

## 二、核心 6 条用户链路（改版实证必测路径）

1. **首页星宝 3 步任务流**（`HomePage.tsx`）
   - 长期记忆胶囊显示正确（已掌握 / 待巩固 / 今日已学）；
   - 3 步任务卡可点击直达对应科目；30 秒新手引导可正常打开与关闭。
2. **数学与阅读核心闸门**（`MathPage.tsx`、`ReadingPage.tsx`）
   - 数学应用题先逐句点读 → 过闸门题 → 显示选项与可拖拽教具；
   - 阅读需逐句点读完才展示题目选项。
3. **英语与识字跟读**（`EnglishPage.tsx`、`LiteracyPage.tsx`）
   - TTS 播报不卡死，无控制台未捕获异常；开放表达与笔顺正常渲染。
4. **高阶思维与表达**（`ThinkingPage.tsx`、`JournalPage.tsx`）
   - 开放题支架气泡可点击填充；录音/语音转文字组件状态切换正常且不阻塞提交。
5. **虚拟成长与财商闭环**（`PetHospitalPage.tsx`、`GardenPage.tsx`、`BankPage.tsx`、`ShopPage.tsx`）
   - 喂食/喂水/买粮正确扣星；小金库存取与利息计算不出现负数余额。
6. **家长端诊断与分享**（`ParentPage.tsx`）
   - 家长 AI 副驾驶结论、下发强化重点、本周成长长图生成与录音回听均可用。

---

## 三、唯一验收命令（合并前必须 100% 绿灯）

```bash
npm run verify
# 等价于：npm run typecheck && npm run lint && npm run test && npm run build
```
