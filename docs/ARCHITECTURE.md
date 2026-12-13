# 技术架构与开发准则（Architecture & Engineering Guidelines）

## 1. 目录结构

```text
christmas-starlight-tree/
├── index.html                  # 单页入口（含微信 viewport、HUD 与弹窗结构）
├── package.json                # 依赖与构建脚本（兼容 Node 16+）
├── vite.config.ts              # Vite 配置（base: './'、Three.js 独立分包）
├── public/
│   ├── photos/                 # 合照静态资源目录（按需替换）
│   └── music/                  # 自定义 BGM 目录（可选）
├── src/
│   ├── config.ts               # ★ 唯一用户定制配置入口（文案、合照、音乐、默认色调）
│   ├── themes.ts               # 三套主题色板定义（暗夜流金 / 梦幻极光 / 翠绿童话）
│   ├── shaders.ts              # 自定义 GLSL Shader（主粒子树/爱心/星河、飘雪、烟花）
│   ├── photoWall.ts            # 3D 拍立得合照星河管理器（懒加载 + Cover 裁剪 + 占位渲染）
│   ├── scene.ts                # Three.js 核心场景、交互手势与 Raycaster 调度
│   ├── audio.ts                # 微信音频解锁管理器（自定义 MP3 + Web Audio 八音盒兜底）
│   ├── styles.css              # 毛玻璃 UI、安全区与防误触样式
│   └── main.ts                 # 应用装配入口、打字机情书与事件绑定
└── .github/workflows/
    └── deploy.yml              # GitHub Pages 自动化 CI/CD 模板
```

## 2. 核心技术准则

1. **GPU 优先渲染准则**：
   - 禁止在 `requestAnimationFrame` 中使用 JS 循环逐帧修改上万个粒子的 `BufferAttribute`。
   - 所有粒子形态插值（树 ↔ 爱心 ↔ 星河）、启幕螺旋汇聚、心跳脉动与飘雪均在顶点着色器（`src/shaders.ts`）中完成。
2. **微信移动端性能与兼容性准则**：
   - 渲染像素比严格限制在 `Math.min(window.devicePixelRatio, 2)`，防止高分屏发烫掉帧。
   - 移动端主粒子数默认 `12,500`，桌面端 `16,500`；使用 `AdditiveBlending` + 径向发光片元着色器替代高开销的全屏后期 Bloom。
   - 严禁引入任何海外 CDN（如 Google Fonts、`unpkg`、`cdnjs`），保证国内微信弱网环境下首屏秒开。
   - 音频必须由首屏用户点击手势触发，同时监听 `WeixinJSBridgeReady`，并在自定义音频缺失/加载失败时无感降级到 Web Audio API 八音盒。
3. **配置与逻辑解耦准则**：
   - 一切个性化内容（称呼、情书、合照、音乐、默认色调）只允许写在 `src/config.ts` 中，不得硬编码散落在 `scene.ts` 或 `index.html`。
4. **图片与资产规范**：
   - `public/photos/` 下的合照建议单张 `< 500KB`、数量 `6 ~ 10` 张，采用相对路径 `'./photos/xxx.jpg'` 引用，确保在任意二级路径部署下正常加载。
