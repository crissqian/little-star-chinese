# AGENTS.md — 给接手部署的 AI 代理

这是一份**部署交接单**，不是产品文档。你的任务是让这个仓库在 GitHub Pages 上稳定跑起来，**不重写业务逻辑**。想了解产品背景请读 README.md，但 README 里「Bolt 配置」「大陆正式版迁移」两段已过时，不要按它改架构。

## 1. 现状基线（接手时先核对，不要凭记忆假设）

- 分支 `main`，HEAD `f6c6507`（feat(去重): 记每道题 + 优先未做 + 掌握题降为1星复习价）
- 远端 `origin https://github.com/crissqian/little-star-learning.git`
- 线上地址 `https://crissqian.github.io/little-star-learning/`
- 线上产物指纹：`index-Bv2fvCfy.js` + Service Worker `star-island-v27`
- 技术栈：Vite 7 + React 18 + TypeScript + Tailwind 3；`base: './'`（相对路径，必须保留，否则子路径/分享链接 404）

核对命令：

```sh
git log --oneline -3
grep -o "star-island-v[0-9]*" public/sw.js | head -1
curl -s https://crissqian.github.io/little-star-learning/ | grep -o 'index-[A-Za-z0-9_-]*\.js' | head -1
```

## 2. 构建与发布

```sh
npm ci
npm run typecheck      # tsc --noEmit，必须 0 错
npm run lint
npm run build          # vite build → dist/
git add -A && git commit -m "deploy: …" && git push origin main
```

- 发布链路：`.github/workflows/deploy.yml`，**push 到 main 就自动构建并部署 Pages**，不需要手动上传、不需要任何 secret。
- 上线验证：Actions 成功后等 1–3 分钟，`curl` 首页 grep 到新的 `index-*.js` 才算发出去；Pages/CDN 有缓存，最多等 10 分钟。
- 只改前端样式/文案时**不必动 sw.js**；改了会被浏览器缓存的静态资源（题库、图标、状态逻辑）**必须**把 `public/sw.js` 里的 `star-island-v27` 数字 +1，否则老用户白屏/拿旧缓存。

## 3. Supabase 硬契约（踩过生产事故，改前必读）

- 项目 `https://fscnzyihywubexjydxpz.supabase.co`，anon key 硬编码在 `src/lib/supabaseClient.ts`（前端公开 key，不是 secret）。
- 所有云端请求有 **6 秒硬超时**（`NETWORK_TIMEOUT_MS`），超时按离线处理走本地缓存——不要删这个 AbortController，删了断网会卡在「加载中」。
- RPC：`load_state(p_code)`、`save_state(p_code, p_payload, p_rev, p_device)`。
- 家庭码 `XINGXING`。后端 `create_family` 只接受 **8 位大写字母/数字**，前端校验必须与之一致。
- **`p_payload` 必须传 JS 对象，绝不能先 `JSON.stringify` 再传。** 曾因把整份状态 dumps 成字符串写进 jsonb 列，导致库里存的是字符串标量，前端 `mergePayload` 展开失败，全站回退到「⭐50 / 活期0 / 定存0」的默认态。改状态读写逻辑时，手写脚本也必须遵守。
- 数据结构 `AppState` 含 `itemLog?`（每题掌握度）。新增字段必须在 `defaultState.ts` 的 `migrateAppState` 里补默认值，否则老数据读进来是 `undefined`。

## 4. 禁止项

- 不改业务规则：星价（`src/lib/economy.ts`，含 `STAR_VALUE_REVIEW = 1`）、题库与选题优先级（`src/lib/itemMemory.ts` 的 `pickByPriority` / `priorityOf`）、奖励与宠物经济、掌握判定（连对≥2 且跨≥2 个不同日期）。
- 不引入新框架、不重构成 Bolt/Expo/React Native、不加后端、不换托管平台。
- 不动「首页顶部显示 手头+银行 合计」这个显示口径。
- 提交信息前缀 `deploy:`（纯部署/文档）或 `fix:`（缺陷），一次只做一件事。
- 不提交 `dist/`、`node_modules/`、`.env`。

## 5. 已知坑

- `git push` 偶发 443 超时或 HTTP2 framing 错误：重试 1–2 次，或 `git -c http.version=HTTP/1.1 push`。
- 本地用 esbuild 跑 `scripts/test-*.ts` 时需 `--alias:@=./src --external:@supabase/supabase-js`，输出到仓库目录内，否则 node 解析不到依赖。
- iPad/移动端 Safari 上 PWA 缓存更顽固，验证新版本请用无痕窗口或先删主屏图标重装。
- `system_profiler` 之类的系统命令与本仓库无关，别在这上面花时间。

## 6. 交付验收清单

1. `npm run typecheck` 与 `npm run build` 本地全过。
2. push 后 Actions 绿，`index-*.js` 指纹变化。
3. 无痕窗口打开线上地址：首页星星数 = 手头 + 银行合计，且与云端一致（不是 50）。
4. 只做了一件事，commit 前缀合规，未改第 4 节列出的任何规则文件。
