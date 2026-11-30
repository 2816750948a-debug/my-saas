# 零成本全栈工作台（方案 B：Vercel + Neon + Better Auth）

面向中国大陆免备案直连场景的完全免费（零绑卡）动态全栈启动模板。

## 技术栈
- **前端与全栈后端**：Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS v4
- **数据库**：Neon Serverless PostgreSQL + Drizzle ORM
- **用户认证与权限**：Better Auth（自托管，国内 100% 直连，无用户数上限）
- **AI 接口代理**：内置 OpenAI 兼容流式转发（SSE，支持 DeepSeek / 硅基流动 / OpenRouter / Gemini）
- **扩展能力**：预留 UploadThing（2GB 免费文件存储）、Ably（600万消息/月实时通信）、Upstash（Redis 限流 + QStash 定时队列）

## 1. 本地开发
```bash
npm install
npm run dev
```

## 2. 一键部署到 Vercel 公网（无需先配数据库即可部署！）
1. 将本仓库推送到你的 GitHub（公开或私有仓库均可）。
2. 使用 GitHub 登录 [Vercel](https://vercel.com)，点击 **Add New -> Project** 导入本仓库，直接点击 **Deploy**。
3. 约 1 分钟后即获得公网地址（部署完成后访问页面即可体验动态 API 和流式响应）。

## 3. 国内免备案直连（绑定自定义/免费二级域名）
> 注意：`*.vercel.app` 默认域名在中国大陆通常无法直连，**必须绑定一个自有域名或免费二级域名**。

1. 准备域名：
   - 纯 0 元：申请支持托管 NS 的免费二级域名（如 `dpdns.org` / `us.kg`）并托管到 Cloudflare DNS。
   - 长期稳妥：购买廉价海外免备案域名（如 `.xyz` / `.top`）并托管到 Cloudflare DNS。
2. 在 Vercel 项目 `Settings -> Domains` 添加你的域名（如 `app.yourdomain.com`）。
3. 按 Vercel 提示在 Cloudflare 添加 `CNAME` 记录（通常指向 `cname.vercel-dns.com` 或 Vercel 分配的专属记录），**务必关闭 Cloudflare 代理小云朵（仅 DNS / 灰色云朵）**。

## 4. 开启 Neon PostgreSQL 持久化与 Better Auth 注册登录
1. 使用 GitHub 登录 [Neon](https://neon.tech)，新建项目（地区建议选 **Singapore**），复制 `DATABASE_URL`。
2. 本地新建 `.env.local` 填入 `DATABASE_URL`，运行建表命令：
   ```bash
   npm run db:push
   ```
3. 在 Vercel 项目 `Settings -> Environment Variables` 填入：
   - `DATABASE_URL`：Neon 连接串
   - `BETTER_AUTH_SECRET`：任意 32 位以上随机字符串
   - `BETTER_AUTH_URL`：你的正式域名（例如 `https://app.yourdomain.com`）
4. 重新触发一次 Deploy，首页状态卡片自动变为绿色「已接入」，数据持久化与注册登录即刻生效！
