# 禅修班笔记文档站

基于 Astro + Starlight 搭建的静态文档站点，用于整理慧灯禅修班的课程笔记和参考资料。

## 快速开始

- `npm install`
- `npm run dev` 在 `http://127.0.0.1:4321` 启动开发服务器。
- 首次启动会索引约 93 MB 的 Markdown 内容，可能需要 1–2 分钟；看到 `Syncing content` 时请等待 `ready` 提示。
- `npm run build` 构建静态产物到 `dist/`。
- `npm run preview` 在本地预览构建结果。

## 目录结构

- `src/content/docs/`：全部课程与参考资料的 Markdown/MDX 文档，按原栏目层级组织。
- `src/components/MarkdownImage.astro`：Markdown 图片的统一渲染组件，接入 `astro:assets` 生成多规格图片。
- `public/`：对外暴露的静态资源（PDF、HTML 思维导图等）。
- `astro.config.mjs`：Starlight 站点配置、Cloudflare 图像白名单与自定义 Markdown 插件。

## Markdown 图片优化

仓库内的 Markdown 图片语法自动替换为 `<MarkdownImage />` 组件，调用 `astro:assets` 在构建期生成多规格图片（AVIF/WebP/PNG，多段宽度）并开启懒加载。现已允许以下远程域名：

- `raw.githubusercontent.com`
- `gblobscdn.gitbook.com`
- `mingguang.im`

如果需要额外域名，请在 `astro.config.mjs` 的 `REMOTE_IMAGE_PATTERNS` 中追加。

## 部署到 Cloudflare Pages

1. 在 Cloudflare Pages 创建项目并连接当前仓库。
2. 构建命令：`npm install && npm run build`
3. 产物目录：`dist`
4. 可选环境变量：
   - Node 版本：Astro 7 要求 Node ≥ 22.12。Cloudflare Pages 默认 Node 已满足，通常无需手动设置；仓库内 `.nvmrc` 已固定为 22 以保证本地/CI 版本一致。如需显式覆盖可设置环境变量 `NODE_VERSION=22`。
   - 若使用私人 npm registry，可在此处配置认证信息。
5. 保存后触发首次构建，成功后即可访问。

**手动上传**：

```
npm run build
npx wrangler pages deploy dist --project-name <your-project>
```

## 其他说明

- Starlight 已默认为标题生成 `id` 和锚点链接，便于外部引用。
- 搜索功能由 Pagefind 自动生成，无需额外配置。
- 项目中保留大量中文内容，编辑前请确认文件编码为 UTF-8。
- 站点地图和 Markdown 索引使用 `astro.config.mjs` 中的 `site` 生成绝对链接。更换域名时请同步更新。

## Markdown 阅读与索引

- 构建会为已发布的课程和参考资料生成静态 Markdown，跳过 `draft: true` 的文档。将网页路径末尾的 `/` 换成 `.md` 即可阅读，例如 `/3lh/03-10/08.md`。首页对应 `/index.md`。
- `/llms.txt` 按课程和参考书列出所有 Markdown 链接。每个文档页的 HTML 头部通过 `rel="alternate"` 声明 Markdown 版本，通过 `rel="index"` 指向索引。
- Markdown 保留原文和网页链接，目录页列出子页面。原网页仍返回 HTML，读取 Markdown 时请直接使用 `.md` 地址。
- 运行 `npm run build` 后，执行 `node scripts/check-markdown.mjs` 校验站点地图、索引、网页声明和示例文章正文。
