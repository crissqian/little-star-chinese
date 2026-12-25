# 小星星学习岛 · 多家庭 PWA 内测上线指南

## 1. 先在 Supabase 启用多家庭隔离数据库（只需做一次）
1. 登录您的 Supabase 控制台（项目 `fscnzyihywubexjydxpz`）。
2. 打开左侧 **SQL Editor** → **New query**。
3. 将仓库中 [20261216000000_003_multi_family_auth.sql](supabase/migrations/20261216000000_003_multi_family_auth.sql) 的全部 SQL 粘贴进去并点击 **Run**。
4. 在 **Authentication → Providers → Email** 中确认已启用 Email 登录（若内测不想让家长等邮件确认，可暂时关闭 `Confirm email`，注册后直接进岛）。

## 2. 上线自定义 HTTPS 域名（推荐 Vercel 或 Cloudflare Pages，免费）
1. 在本目录执行构建：
   ```bash
   npm install
   npm run build
   ```
2. 方式 A（Vercel CLI 一键部署）：
   ```bash
   npx vercel --prod
   ```
   部署完成后在 Vercel 后台 **Settings → Domains** 绑定您的自定义域名（自动配好 HTTPS）。
3. 方式 B（Cloudflare Pages）：直接将 `dist/` 文件夹拖入 Cloudflare Pages 创建项目，并绑定自定义域名（国内访问可配合合适解析）。

> **安全提醒**：`index.html` 中的 `PRESET` 必须保持为空字符串 `''`，切勿预置自家家庭码，确保每位新家长都通过自己的邮箱注册进入独立空间。

## 3. 首批 10–30 个家庭内测安装方式
- **苹果手机 / iPad（Safari）**：打开您的域名 → 点底部分享按钮 `↑` → **添加到主屏幕** → 从桌面图标全屏打开。
- **安卓手机（Chrome / Edge / 自带浏览器）**：打开域名后点右上角菜单 → **安装应用 / 添加到桌面**。
- **家长入口**：注册时填家长邮箱 + 密码 + 孩子昵称，系统自动生成隔离档案（最多可建 3 个孩子）；老家庭码用户（如 `LITTLEB1`）注册登录后可在注册页或账号设置里认领旧数据。
- **查看周报**：孩子端「我的」→「家长中心」（支持 4 位密码或算术家长门）→ 默认第一屏即为**「周报」**（含本周 1080×1350 长图导出与成长曲线）。
