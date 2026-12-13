---
name: christmas-tree-customizer
description: >-
  Use this skill when the user wants to customize, update photos, edit love letter
  copy, change background music, adjust default theme colors, preview, or deploy
  the Christmas Starlight Tree WebGL project located at
  /Users/and1zzz/Desktop/作品集/christmas-starlight-tree.
---

# Christmas Starlight Tree 专属定制与维护指南

本 Skill 用于快速维护和个性化定制微信移动端 3D 粒子圣诞树项目。

## 项目定位与关键文件

- **项目根目录**：`/Users/and1zzz/Desktop/作品集/christmas-starlight-tree`
- **唯一定制配置入口**：`src/config.ts`（所有称呼、标题、情书、合照列表、音乐、默认色调均在此处）
- **三套主题色板**：`src/themes.ts`（`gold` 暗夜流金、`aurora` 梦幻极光、`emerald` 翠绿童话）
- **核心渲染与 Shader**：`src/shaders.ts`、`src/scene.ts`、`src/photoWall.ts`
- **音频管理**：`src/audio.ts`（支持自定义 MP3 与内置八音盒自动兜底）
- **静态资源目录**：
  - 合照目录：`public/photos/`
  - 音乐目录：`public/music/`

---

## 常见定制操作步骤

### 1. 修改称呼、标题、情书或默认色调
1. 读取并编辑 `/Users/and1zzz/Desktop/作品集/christmas-starlight-tree/src/config.ts`。
2. 按用户要求更新对应字段：
   - `pageTitle`：微信顶部标题栏文字
   - `defaultTheme`：`'gold' | 'aurora' | 'emerald'`
   - `intro`：启幕页称呼、副标题、按钮文字
   - `hud`：主界面顶部主副标题
   - `letter`：情书标题、`paragraphs` 段落数组、`signature` 落款与 `date` 日期
3. 运行验证：`npm run build`。

### 2. 替换或新增合照（回忆星河）
1. 将用户提供的照片复制到 `public/photos/`，建议使用简短英文/数字命名（如 `01.jpg`、`02.jpg`，避免中文或空格导致部分静态托管 URL 编码问题）。
2. 若单张照片体积大于 800KB，建议提醒用户或使用系统工具（如 `sips`）等比压缩宽度至 1200px 以内，保证微信端秒开。
3. 更新 `src/config.ts` 中的 `photos` 数组：
   - `url` 必须使用相对路径格式 `'./photos/01.jpg'`（切勿用 `/photos/01.jpg`，以兼容 GitHub Pages 二级子路径）。
   - 同步填写每张照片的 `title` 与 `date`。
4. 运行验证：`npm run build`。

### 3. 替换自定义背景音乐
1. 将音频文件（推荐 MP3，128kbps 左右以控制体积）复制到 `public/music/bgm.mp3`。
2. 更新 `src/config.ts` 中 `music.url` 为 `'./music/bgm.mp3'`。
3. 如用户希望恢复内置圣诞八音盒旋律，将 `music.url` 设回 `''` 即可。

### 4. 本地微信真机预览与构建上线
- **本地手机微信预览**：在项目根目录运行 `npm run dev`，将终端显示的局域网地址（`http://192.168.x.x:5173/`）发到微信“文件传输助手”直接点开测试。
- **生产构建校验**：每次修改完成后必须执行 `npm run build`，确保 TypeScript（`tsc`）与 Vite 打包零报错。
- **部署推荐**：
  - 优先推送至 GitHub 后接入 **腾讯云 EdgeOne Pages / 阿里云 ESA Pages** 或 **Cloudflare Pages（绑定自定义域名）**，构建命令 `npm run build`，输出目录 `dist`。
  - 项目已内置 `.github/workflows/deploy.yml` 可直接用于 GitHub Pages 自动部署。

---

## 开发红线（必须遵守）

1. **零海外 CDN 依赖**：严禁在 `index.html` 或代码中引入 Google Fonts、`unpkg`、`cdnjs` 等海外外链，确保国内微信弱网下秒开。
2. **保持相对路径**：`vite.config.ts` 的 `base: './'` 与资源引用 `'./photos/...'` 不得改为绝对根路径。
3. **GPU 优先原则**：所有粒子动画、形态插值与飘雪必须在 `src/shaders.ts` 的 GLSL 中执行，严禁在每帧 JS 循环中重写上万粒子的位置数组；像素比上限保持 `Math.min(window.devicePixelRatio, 2)`。
4. **环境兼容性**：本机 Node 为 v16，升级依赖时避免引入要求 Node 18+/20+ 的 Vite 大版本。
