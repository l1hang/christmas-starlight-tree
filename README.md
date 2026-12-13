# Christmas Starlight Tree · 专属 3D 粒子圣诞星光树

一款专为**微信手机端丝滑观看**打造的浪漫 3D 粒子流光圣诞树网页应用。零海外 CDN 依赖，单指 360° 丝滑旋转，支持三套色调一键切换、三种形态流畅变身、专属合照星河、指尖绽放烟花与打字机圣诞情书。

---

## 核心亮点

- **三种色调一键丝滑切换**：暗夜流金 / 梦幻极光 / 翠绿童话（GPU Uniform 实时平滑渐变）。
- **三种形态流光变身（Morphing）**：
  - `🎄 圣诞树`：12,500+ ~ 16,500+ 颗 GPU 发光粒子构成的黄金螺旋树体、流光丝带、旋转八芒星与树下可点击礼物盒。
  - `💖 星空爱心`：粒子瞬间重组成带浪漫双心跳脉动的 3D 立体发光爱心。
  - `✨ 回忆星河`：粒子散作三旋臂银河，环绕悬浮着可点击放大查看的 3D 拍立得合照墙。
- **微信移动端深度优化**：
  - 全部粒子动效与飘雪由自定义 GLSL Shader 在 GPU 中运算，稳跑 60fps 不发烫。
  - 仪式感启幕页同步解锁微信音频播放；内置柔和圣诞八音盒旋律兜底，不放 MP3 也有音乐。
  - 禁用微信下拉露底与双指误缩放，支持安全区（`safe-area-inset`）适配。

---

## 快速开始与本地手机微信实测

```bash
# 1. 安装依赖
npm install

# 2. 启动局域网开发服务（--host 已默认开启）
npm run dev
```

启动后终端会输出 `Network: http://192.168.x.x:5173/`，确保手机和电脑连在同一个 Wi-Fi 下，**把该地址发到微信“文件传输助手”点击打开**，即可直接在微信里实测真实手感！

---

## 傻瓜式定制指南（替换照片、文案与音乐）

所有需要个性化的内容都集中在 [`src/config.ts`](./src/config.ts) 这一个文件中：

1. **修改称呼、标题与情书文案**：编辑 `SITE_CONFIG.intro`、`SITE_CONFIG.hud` 和 `SITE_CONFIG.letter`。
2. **修改默认进入的色调**：将 `SITE_CONFIG.defaultTheme` 改为 `'gold'`、`'aurora'` 或 `'emerald'`。
3. **放入你们的合照**：
   - 将照片放入 `public/photos/` 目录（建议 6~10 张，单张压缩至 500KB 以内，JPG/WebP 格式最佳）。
   - 在 `src/config.ts` 的 `photos` 数组中把 `url` 改为 `'./photos/01.jpg'`，并写好对应的 `title` 和 `date`。
   - 照片会自动居中裁切成拍立得比例，绝不拉伸变形。
4. **放入自定义背景音乐（可选）**：
   - 将 MP3 放入 `public/music/bgm.mp3`，在 `src/config.ts` 中把 `music.url` 改为 `'./music/bgm.mp3'`。
   - 若留空，则自动播放内置的圣诞八音盒旋律。

> 💡 本项目已配套封装为 Antigravity 全局 Skill（`christmas-tree-customizer`）。以后想替换照片、改文案、换音乐或部署，直接对 AI 说一声即可自动完成！

---

## 推荐免费上线部署方式（国内微信直达不卡顿）

项目已配置 `base: './'`，可直接零改动部署到任意静态托管平台：

1. **腾讯云 EdgeOne Pages / 阿里云 ESA Pages（国内首选）**：
   - 推送代码到 GitHub → 在控制台关联仓库 → 构建命令 `npm run build`，输出目录 `dist` → Push 即自动部署。
2. **Cloudflare Pages + 自定义域名**：
   - 关联 GitHub 仓库，构建命令 `npm run build`，输出目录 `dist`，绑定自定义域名后国内访问稳定且防微信拦截。
3. **GitHub Pages（已内置 CI/CD）**：
   - 项目已包含 [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml)，推送到 `main` 分支后在仓库 `Settings → Pages → Source` 选择 `GitHub Actions` 即可自动构建发布。

> 详细架构设计与开发准则请参阅 [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md)。

---

<p align="center">
  Crafted with ✨ by <strong>我一枪不开</strong> (<a href="https://github.com/l1hang">@l1hang</a>)
</p>
